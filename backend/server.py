from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

security = HTTPBearer(auto_error=False)

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    picture: Optional[str] = None
    password_hash: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DrinkItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    identification_number: str
    is_ml: bool  # True if unit is ml, False if descriptive
    user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DrinkIngredient(BaseModel):
    item_id: str
    quantity: float

class Drink(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    price: float
    ingredients: List[DrinkIngredient]
    preparation_method: str
    user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== INPUT MODELS ====================

class RegisterInput(BaseModel):
    email: str
    password: str
    name: str

class LoginInput(BaseModel):
    email: str
    password: str

class DrinkItemInput(BaseModel):
    name: str
    identification_number: str
    is_ml: bool

class DrinkInput(BaseModel):
    name: str
    price: float
    ingredients: List[DrinkIngredient]
    preparation_method: str

# ==================== AUTH HELPERS ====================

async def get_current_user(request: Request) -> User:
    # Check cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header[7:]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find valid session
    session = await db.user_sessions.find_one({
        "session_token": session_token,
        "expires_at": {"$gt": datetime.now(timezone.utc).isoformat()}
    })
    
    if not session:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    
    # Find user
    user_doc = await db.users.find_one({"id": session["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Convert ISO string timestamps back to datetime
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(input: RegisterInput):
    # Check if user exists
    existing = await db.users.find_one({"email": input.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=input.email,
        name=input.name,
        password_hash=hash_password(input.password)
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create session
    session = UserSession(
        user_id=user.id,
        session_token=str(uuid.uuid4()),
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    
    session_dict = session.model_dump()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    return {
        "session_token": session.session_token,
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "picture": user.picture
        }
    }

@api_router.post("/auth/login")
async def login(input: LoginInput):
    # Find user
    user_doc = await db.users.find_one({"email": input.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not user_doc.get('password_hash') or not verify_password(input.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create session
    session = UserSession(
        user_id=user_doc['id'],
        session_token=str(uuid.uuid4()),
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    
    session_dict = session.model_dump()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    return {
        "session_token": session.session_token,
        "user": {
            "id": user_doc['id'],
            "email": user_doc['email'],
            "name": user_doc['name'],
            "picture": user_doc.get('picture')
        }
    }

@api_router.post("/auth/google-session")
async def google_session(request: Request):
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    # Call Emergent auth API
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            response.raise_for_status()
            data = response.json()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to verify session: {str(e)}")
    
    # Check if user exists
    user_doc = await db.users.find_one({"email": data['email']}, {"_id": 0})
    
    if not user_doc:
        # Create new user
        user = User(
            email=data['email'],
            name=data['name'],
            picture=data.get('picture')
        )
        user_dict = user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
        user_id = user.id
    else:
        user_id = user_doc['id']
    
    # Create session
    session = UserSession(
        user_id=user_id,
        session_token=data['session_token'],
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    
    session_dict = session.model_dump()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    return {
        "session_token": session.session_token,
        "user": {
            "id": user_id,
            "email": data['email'],
            "name": data['name'],
            "picture": data.get('picture')
        }
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "picture": user.picture
    }

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"message": "Logged out"}

# ==================== DRINK ITEMS ROUTES ====================

@api_router.post("/drink-items", response_model=DrinkItem)
async def create_drink_item(input: DrinkItemInput, request: Request):
    user = await get_current_user(request)
    
    item = DrinkItem(
        name=input.name,
        identification_number=input.identification_number,
        is_ml=input.is_ml,
        user_id=user.id
    )
    
    item_dict = item.model_dump()
    item_dict['created_at'] = item_dict['created_at'].isoformat()
    
    await db.drink_items.insert_one(item_dict)
    return item

@api_router.get("/drink-items", response_model=List[DrinkItem])
async def get_drink_items(request: Request):
    user = await get_current_user(request)
    
    items = await db.drink_items.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    
    for item in items:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    
    return items

@api_router.put("/drink-items/{item_id}", response_model=DrinkItem)
async def update_drink_item(item_id: str, input: DrinkItemInput, request: Request):
    user = await get_current_user(request)
    
    item = await db.drink_items.find_one({"id": item_id, "user_id": user.id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = {
        "name": input.name,
        "identification_number": input.identification_number,
        "is_ml": input.is_ml
    }
    
    await db.drink_items.update_one({"id": item_id}, {"$set": update_data})
    
    updated_item = await db.drink_items.find_one({"id": item_id}, {"_id": 0})
    if isinstance(updated_item.get('created_at'), str):
        updated_item['created_at'] = datetime.fromisoformat(updated_item['created_at'])
    
    return DrinkItem(**updated_item)

@api_router.delete("/drink-items/{item_id}")
async def delete_drink_item(item_id: str, request: Request):
    user = await get_current_user(request)
    
    result = await db.drink_items.delete_one({"id": item_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return {"message": "Item deleted"}

# ==================== DRINKS ROUTES ====================

@api_router.post("/drinks", response_model=Drink)
async def create_drink(input: DrinkInput, request: Request):
    user = await get_current_user(request)
    
    drink = Drink(
        name=input.name,
        price=input.price,
        ingredients=input.ingredients,
        preparation_method=input.preparation_method,
        user_id=user.id
    )
    
    drink_dict = drink.model_dump()
    drink_dict['created_at'] = drink_dict['created_at'].isoformat()
    
    await db.drinks.insert_one(drink_dict)
    return drink

@api_router.get("/drinks", response_model=List[Drink])
async def get_drinks(request: Request):
    user = await get_current_user(request)
    
    drinks = await db.drinks.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    
    for drink in drinks:
        if isinstance(drink.get('created_at'), str):
            drink['created_at'] = datetime.fromisoformat(drink['created_at'])
    
    return drinks

@api_router.get("/drinks/{drink_id}", response_model=Drink)
async def get_drink(drink_id: str, request: Request):
    user = await get_current_user(request)
    
    drink = await db.drinks.find_one({"id": drink_id, "user_id": user.id}, {"_id": 0})
    if not drink:
        raise HTTPException(status_code=404, detail="Drink not found")
    
    if isinstance(drink.get('created_at'), str):
        drink['created_at'] = datetime.fromisoformat(drink['created_at'])
    
    return Drink(**drink)

@api_router.put("/drinks/{drink_id}", response_model=Drink)
async def update_drink(drink_id: str, input: DrinkInput, request: Request):
    user = await get_current_user(request)
    
    drink = await db.drinks.find_one({"id": drink_id, "user_id": user.id}, {"_id": 0})
    if not drink:
        raise HTTPException(status_code=404, detail="Drink not found")
    
    update_data = {
        "name": input.name,
        "price": input.price,
        "ingredients": [ing.model_dump() for ing in input.ingredients],
        "preparation_method": input.preparation_method
    }
    
    await db.drinks.update_one({"id": drink_id}, {"$set": update_data})
    
    updated_drink = await db.drinks.find_one({"id": drink_id}, {"_id": 0})
    if isinstance(updated_drink.get('created_at'), str):
        updated_drink['created_at'] = datetime.fromisoformat(updated_drink['created_at'])
    
    return Drink(**updated_drink)

@api_router.delete("/drinks/{drink_id}")
async def delete_drink(drink_id: str, request: Request):
    user = await get_current_user(request)
    
    result = await db.drinks.delete_one({"id": drink_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Drink not found")
    
    return {"message": "Drink deleted"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
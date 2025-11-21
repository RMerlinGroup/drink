# Auth-Gated App Testing Playbook

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API
```bash
# Test auth endpoint
curl -X GET "https://your-app.com/api/auth/me" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test protected endpoints
curl -X GET "https://your-app.com/api/drink-items" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

## Critical Fix: ID Schema

MongoDB + Pydantic ID Mapping:
- Pydantic Model uses 'id'
- MongoDB stores as '_id'
- Session references user via user_id

User document structure:
```json
{
  "id": "user-123",
  "email": "test@example.com",
  "name": "Test User"
}
```

Session document structure:
```json
{
  "user_id": "user-123",
  "session_token": "token-xyz",
  "expires_at": "2025-01-20T00:00:00.000Z"
}
```

## Success Indicators
✅ /api/auth/me returns user data
✅ Dashboard loads without redirect
✅ CRUD operations work

## Failure Indicators
❌ "User not found" errors
❌ 401 Unauthorized responses
❌ Redirect to login page
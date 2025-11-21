#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import uuid

class DrinkMakerAPITester:
    def __init__(self, base_url="https://drink-delivery-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def make_request(self, method, endpoint, data=None, headers=None):
        """Make HTTP request with proper headers"""
        url = f"{self.api_url}/{endpoint}"
        
        default_headers = {'Content-Type': 'application/json'}
        if self.session_token:
            default_headers['Authorization'] = f'Bearer {self.session_token}'
        
        if headers:
            default_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers)
            
            return response
        except Exception as e:
            print(f"Request error: {str(e)}")
            return None

    def test_user_registration(self):
        """Test user registration"""
        timestamp = int(datetime.now().timestamp())
        test_data = {
            "email": f"test.user.{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        response = self.make_request('POST', 'auth/register', test_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if 'session_token' in data and 'user' in data:
                self.session_token = data['session_token']
                self.user_id = data['user']['id']
                self.log_test("User Registration", True)
                return True
            else:
                self.log_test("User Registration", False, "Missing session_token or user in response")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("User Registration", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        # First register a user
        timestamp = int(datetime.now().timestamp())
        register_data = {
            "email": f"login.test.{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Login Test User {timestamp}"
        }
        
        # Register user
        reg_response = self.make_request('POST', 'auth/register', register_data)
        if not reg_response or reg_response.status_code != 200:
            self.log_test("User Login (Setup)", False, "Failed to create test user")
            return False
        
        # Clear session token to test login
        self.session_token = None
        
        # Now test login
        login_data = {
            "email": register_data["email"],
            "password": register_data["password"]
        }
        
        response = self.make_request('POST', 'auth/login', login_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if 'session_token' in data and 'user' in data:
                self.session_token = data['session_token']
                self.user_id = data['user']['id']
                self.log_test("User Login", True)
                return True
            else:
                self.log_test("User Login", False, "Missing session_token or user in response")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("User Login", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        if not self.session_token:
            self.log_test("Auth Me", False, "No session token available")
            return False
        
        response = self.make_request('GET', 'auth/me')
        
        if response and response.status_code == 200:
            data = response.json()
            if 'id' in data and 'email' in data and 'name' in data:
                self.log_test("Auth Me", True)
                return True
            else:
                self.log_test("Auth Me", False, "Missing required user fields")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Auth Me", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_google_oauth_simulation(self):
        """Test Google OAuth endpoint (simulation)"""
        # This would normally require a valid session ID from Emergent Auth
        # For testing purposes, we'll just verify the endpoint exists and handles errors properly
        
        response = self.make_request('POST', 'auth/google-session', {}, {'X-Session-ID': 'invalid-session-id'})
        
        if response and response.status_code == 400:
            # Expected behavior for invalid session ID
            self.log_test("Google OAuth (Error Handling)", True)
            return True
        else:
            self.log_test("Google OAuth (Error Handling)", False, f"Unexpected response: {response.status_code if response else 'None'}")
        
        return False

    def test_create_drink_item(self):
        """Test creating a drink item"""
        if not self.session_token:
            self.log_test("Create Drink Item", False, "No session token available")
            return False, None
        
        test_data = {
            "name": f"Test Vodka {datetime.now().timestamp()}",
            "identification_number": f"VDK-{int(datetime.now().timestamp())}",
            "is_ml": True
        }
        
        response = self.make_request('POST', 'drink-items', test_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if 'id' in data and data['name'] == test_data['name']:
                self.log_test("Create Drink Item", True)
                return True, data['id']
            else:
                self.log_test("Create Drink Item", False, "Invalid response data")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Create Drink Item", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False, None

    def test_get_drink_items(self):
        """Test getting drink items"""
        if not self.session_token:
            self.log_test("Get Drink Items", False, "No session token available")
            return False
        
        response = self.make_request('GET', 'drink-items')
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                self.log_test("Get Drink Items", True)
                return True
            else:
                self.log_test("Get Drink Items", False, "Response is not a list")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Get Drink Items", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_update_drink_item(self, item_id):
        """Test updating a drink item"""
        if not self.session_token or not item_id:
            self.log_test("Update Drink Item", False, "No session token or item ID available")
            return False
        
        update_data = {
            "name": f"Updated Vodka {datetime.now().timestamp()}",
            "identification_number": f"UPD-{int(datetime.now().timestamp())}",
            "is_ml": False
        }
        
        response = self.make_request('PUT', f'drink-items/{item_id}', update_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if data['name'] == update_data['name'] and data['is_ml'] == update_data['is_ml']:
                self.log_test("Update Drink Item", True)
                return True
            else:
                self.log_test("Update Drink Item", False, "Data not updated correctly")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Update Drink Item", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_create_drink(self, item_id):
        """Test creating a drink"""
        if not self.session_token or not item_id:
            self.log_test("Create Drink", False, "No session token or item ID available")
            return False, None
        
        test_data = {
            "name": f"Test Caipirinha {datetime.now().timestamp()}",
            "price": 15.50,
            "ingredients": [
                {
                    "item_id": item_id,
                    "quantity": 50.0
                }
            ],
            "preparation_method": "Misture todos os ingredientes em um copo com gelo."
        }
        
        response = self.make_request('POST', 'drinks', test_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if 'id' in data and data['name'] == test_data['name']:
                self.log_test("Create Drink", True)
                return True, data['id']
            else:
                self.log_test("Create Drink", False, "Invalid response data")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Create Drink", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False, None

    def test_get_drinks(self):
        """Test getting drinks"""
        if not self.session_token:
            self.log_test("Get Drinks", False, "No session token available")
            return False
        
        response = self.make_request('GET', 'drinks')
        
        if response and response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                self.log_test("Get Drinks", True)
                return True
            else:
                self.log_test("Get Drinks", False, "Response is not a list")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Get Drinks", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_get_drink_by_id(self, drink_id):
        """Test getting a specific drink"""
        if not self.session_token or not drink_id:
            self.log_test("Get Drink by ID", False, "No session token or drink ID available")
            return False
        
        response = self.make_request('GET', f'drinks/{drink_id}')
        
        if response and response.status_code == 200:
            data = response.json()
            if 'id' in data and data['id'] == drink_id:
                self.log_test("Get Drink by ID", True)
                return True
            else:
                self.log_test("Get Drink by ID", False, "Invalid response data")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Get Drink by ID", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_update_drink(self, drink_id, item_id):
        """Test updating a drink"""
        if not self.session_token or not drink_id or not item_id:
            self.log_test("Update Drink", False, "Missing required parameters")
            return False
        
        update_data = {
            "name": f"Updated Caipirinha {datetime.now().timestamp()}",
            "price": 18.00,
            "ingredients": [
                {
                    "item_id": item_id,
                    "quantity": 60.0
                }
            ],
            "preparation_method": "Método atualizado: Misture bem e sirva gelado."
        }
        
        response = self.make_request('PUT', f'drinks/{drink_id}', update_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if data['name'] == update_data['name'] and data['price'] == update_data['price']:
                self.log_test("Update Drink", True)
                return True
            else:
                self.log_test("Update Drink", False, "Data not updated correctly")
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Update Drink", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_delete_drink(self, drink_id):
        """Test deleting a drink"""
        if not self.session_token or not drink_id:
            self.log_test("Delete Drink", False, "No session token or drink ID available")
            return False
        
        response = self.make_request('DELETE', f'drinks/{drink_id}')
        
        if response and response.status_code == 200:
            self.log_test("Delete Drink", True)
            return True
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Delete Drink", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_delete_drink_item(self, item_id):
        """Test deleting a drink item"""
        if not self.session_token or not item_id:
            self.log_test("Delete Drink Item", False, "No session token or item ID available")
            return False
        
        response = self.make_request('DELETE', f'drink-items/{item_id}')
        
        if response and response.status_code == 200:
            self.log_test("Delete Drink Item", True)
            return True
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Delete Drink Item", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def test_logout(self):
        """Test logout"""
        if not self.session_token:
            self.log_test("Logout", False, "No session token available")
            return False
        
        response = self.make_request('POST', 'auth/logout')
        
        if response and response.status_code == 200:
            self.log_test("Logout", True)
            return True
        else:
            error_msg = response.json().get('detail', 'Unknown error') if response else 'No response'
            self.log_test("Logout", False, f"Status: {response.status_code if response else 'None'}, Error: {error_msg}")
        
        return False

    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("🚀 Starting Drink Maker API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Authentication Tests
        print("\n📋 Authentication Tests:")
        self.test_user_registration()
        self.test_user_login()
        self.test_auth_me()
        self.test_google_oauth_simulation()
        
        # Drink Items CRUD Tests
        print("\n🥃 Drink Items CRUD Tests:")
        item_created, item_id = self.test_create_drink_item()
        self.test_get_drink_items()
        
        if item_created and item_id:
            self.test_update_drink_item(item_id)
            
            # Drinks CRUD Tests (requires item)
            print("\n🍹 Drinks CRUD Tests:")
            drink_created, drink_id = self.test_create_drink(item_id)
            self.test_get_drinks()
            
            if drink_created and drink_id:
                self.test_get_drink_by_id(drink_id)
                self.test_update_drink(drink_id, item_id)
                self.test_delete_drink(drink_id)
            
            # Clean up item
            self.test_delete_drink_item(item_id)
        
        # Logout Test
        print("\n🚪 Logout Test:")
        self.test_logout()
        
        # Print Results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed!")
            print("\nFailed tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['test']}: {result['details']}")
            return 1

def main():
    tester = DrinkMakerAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())
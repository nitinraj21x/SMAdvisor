#!/usr/bin/env python3
"""
Test script for MSAdvisor authentication system
"""

import requests
import json
import time

BASE_URL = "http://localhost:8000"

def test_auth_system():
    print("🧪 Testing MSAdvisor Authentication System")
    print("=" * 50)
    
    # Test data
    test_user = {
        "username": "testuser",
        "email": "test@example.com",
        "password": "testpass123",
        "full_name": "Test User"
    }
    
    print("\n1. Testing user registration...")
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json=test_user)
        if response.status_code == 200:
            print("✅ Registration successful")
            user_data = response.json()
            print(f"   Created user: {user_data['username']} ({user_data['email']})")
        else:
            print(f"❌ Registration failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to backend. Make sure it's running on port 8000")
        print("   Start with: cd backend && uvicorn main:app --reload")
        return False
    
    print("\n2. Testing user login...")
    try:
        login_data = {
            "username": test_user["username"],
            "password": test_user["password"]
        }
        response = requests.post(f"{BASE_URL}/auth/login", json=login_data)
        if response.status_code == 200:
            print("✅ Login successful")
            token_data = response.json()
            token = token_data["access_token"]
            print(f"   Token type: {token_data['token_type']}")
            print(f"   Token (first 20 chars): {token[:20]}...")
        else:
            print(f"❌ Login failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Login error: {e}")
        return False
    
    print("\n3. Testing protected endpoint access...")
    try:
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        if response.status_code == 200:
            print("✅ Protected endpoint access successful")
            user_info = response.json()
            print(f"   User info: {user_info['username']} - {user_info['full_name']}")
        else:
            print(f"❌ Protected endpoint failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Protected endpoint error: {e}")
        return False
    
    print("\n4. Testing stock data endpoint (protected)...")
    try:
        response = requests.get(f"{BASE_URL}/api/data/AAPL", headers=headers)
        if response.status_code == 200:
            print("✅ Stock data endpoint accessible")
            data = response.json()
            print(f"   Retrieved {len(data['data'])} data points for {data['ticker']}")
        else:
            print(f"❌ Stock data endpoint failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Stock data endpoint error: {e}")
        return False
    
    print("\n5. Testing unauthorized access...")
    try:
        response = requests.get(f"{BASE_URL}/api/data/AAPL")  # No token
        if response.status_code == 401:
            print("✅ Unauthorized access properly blocked")
        else:
            print(f"❌ Unauthorized access not blocked: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Unauthorized test error: {e}")
        return False
    
    print("\n🎉 All authentication tests passed!")
    print("\nNext steps:")
    print("1. Start frontend: cd frontend && npm run dev")
    print("2. Visit: http://localhost:5173")
    print("3. Register/login with the web interface")
    
    return True

if __name__ == "__main__":
    success = test_auth_system()
    if not success:
        print("\n❌ Some tests failed. Check the backend is running and try again.")
        exit(1)
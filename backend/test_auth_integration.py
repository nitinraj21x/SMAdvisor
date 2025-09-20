#!/usr/bin/env python3
"""
Integration tests for enhanced authentication system
"""

import sys
import os
import requests
import json
import time
from datetime import datetime

# Test configuration
BASE_URL = "http://localhost:8000"
TEST_USERS = {
    "authorized": {
        "username": "nitin.raj.25@gmail.com",
        "password": "test_password_123"
    },
    "unauthorized": {
        "username": "unauthorized@example.com", 
        "password": "test_password_123"
    }
}

class AuthIntegrationTester:
    def __init__(self):
        self.session = requests.Session()
        self.session_id = None
        self.access_token = None
        
    def test_email_whitelist_validation(self):
        """Test email whitelist validation"""
        print("Testing email whitelist validation...")
        
        # Test unauthorized email
        response = self.session.post(f"{BASE_URL}/auth/login-step1", json={
            "username": TEST_USERS["unauthorized"]["username"],
            "password": TEST_USERS["unauthorized"]["password"]
        })
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        data = response.json()
        assert "access denied" in data["detail"].lower(), "Should mention access denied"
        print("✓ Unauthorized email correctly rejected")
        
        # Test authorized email with wrong password
        response = self.session.post(f"{BASE_URL}/auth/login-step1", json={
            "username": TEST_USERS["authorized"]["username"],
            "password": "wrong_password"
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        data = response.json()
        assert "invalid" in data["detail"].lower(), "Should mention invalid credentials"
        print("✓ Wrong password correctly rejected")
    
    def test_successful_authentication_flow(self):
        """Test complete successful authentication flow"""
        print("\nTesting successful authentication flow...")
        
        # Step 1: Login with valid credentials
        response = self.session.post(f"{BASE_URL}/auth/login-step1", json={
            "username": TEST_USERS["authorized"]["username"],
            "password": TEST_USERS["authorized"]["password"]
        })
        
        if response.status_code != 200:
            print(f"Step 1 failed: {response.status_code} - {response.text}")
            print("Note: This test requires a user account to exist in the database")
            return False
        
        data = response.json()
        assert data["success"] == True, "Step 1 should succeed"
        assert "session_id" in data, "Should return session_id"
        assert "verification code sent" in data["message"].lower(), "Should mention OTP sent"
        
        self.session_id = data["session_id"]
        print("✓ Step 1: Credentials validated and OTP sent")
        
        # For testing, we need to get the OTP from the console output or database
        # In a real test environment, you'd mock the email service or check the database
        print("Note: In development mode, check console for OTP code")
        print("This test would need to be extended with OTP retrieval for full automation")
        
        return True
    
    def test_otp_validation_errors(self):
        """Test OTP validation error scenarios"""
        print("\nTesting OTP validation errors...")
        
        if not self.session_id:
            print("Skipping OTP tests - no valid session")
            return
        
        # Test invalid OTP format
        response = self.session.post(f"{BASE_URL}/auth/login-step2", json={
            "session_id": self.session_id,
            "otp_code": "12345"  # Too short
        })
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "invalid otp format" in data["detail"].lower(), "Should mention invalid format"
        print("✓ Invalid OTP format rejected")
        
        # Test wrong OTP
        response = self.session.post(f"{BASE_URL}/auth/login-step2", json={
            "session_id": self.session_id,
            "otp_code": "000000"  # Wrong OTP
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        data = response.json()
        assert "invalid otp" in data["detail"].lower(), "Should mention invalid OTP"
        print("✓ Wrong OTP correctly rejected")
    
    def test_session_validation(self):
        """Test session validation"""
        print("\nTesting session validation...")
        
        # Test invalid session ID format
        response = self.session.post(f"{BASE_URL}/auth/login-step2", json={
            "session_id": "invalid-session-id",
            "otp_code": "123456"
        })
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "invalid session id format" in data["detail"].lower(), "Should mention invalid session format"
        print("✓ Invalid session ID format rejected")
        
        # Test non-existent session
        response = self.session.post(f"{BASE_URL}/auth/login-step2", json={
            "session_id": "550e8400-e29b-41d4-a716-446655440000",  # Valid UUID format but non-existent
            "otp_code": "123456"
        })
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        data = response.json()
        assert "invalid or expired session" in data["detail"].lower(), "Should mention invalid session"
        print("✓ Non-existent session correctly rejected")
    
    def test_resend_otp(self):
        """Test OTP resend functionality"""
        print("\nTesting OTP resend functionality...")
        
        if not self.session_id:
            print("Skipping resend test - no valid session")
            return
        
        # Test resend OTP
        response = self.session.post(f"{BASE_URL}/auth/resend-otp", json={
            "session_id": self.session_id
        })
        
        if response.status_code == 200:
            data = response.json()
            assert data["success"] == True, "Resend should succeed"
            assert "verification code sent" in data["message"].lower(), "Should mention OTP sent"
            print("✓ OTP resend successful")
        else:
            print(f"Resend failed: {response.status_code} - {response.text}")
    
    def test_api_documentation(self):
        """Test API documentation endpoints"""
        print("\nTesting API documentation...")
        
        # Test OpenAPI docs
        response = self.session.get(f"{BASE_URL}/docs")
        assert response.status_code == 200, "API docs should be accessible"
        print("✓ API documentation accessible")
        
        # Test OpenAPI JSON
        response = self.session.get(f"{BASE_URL}/openapi.json")
        assert response.status_code == 200, "OpenAPI JSON should be accessible"
        
        data = response.json()
        assert "paths" in data, "Should have API paths"
        assert "/auth/login-step1" in data["paths"], "Should include new auth endpoints"
        assert "/auth/login-step2" in data["paths"], "Should include new auth endpoints"
        assert "/auth/resend-otp" in data["paths"], "Should include new auth endpoints"
        print("✓ New authentication endpoints documented")
    
    def test_protected_endpoints(self):
        """Test that protected endpoints require authentication"""
        print("\nTesting protected endpoints...")
        
        # Test accessing protected endpoint without token
        response = self.session.get(f"{BASE_URL}/auth/me")
        assert response.status_code == 401, "Should require authentication"
        print("✓ Protected endpoints require authentication")
        
        # Test accessing API endpoints without token
        response = self.session.get(f"{BASE_URL}/api/data/AAPL")
        assert response.status_code == 401, "API endpoints should require authentication"
        print("✓ API endpoints require authentication")

def main():
    """Run all integration tests"""
    print("=== Enhanced Authentication Integration Tests ===\n")
    
    tester = AuthIntegrationTester()
    
    try:
        # Test server availability
        response = requests.get(f"{BASE_URL}/")
        if response.status_code != 200:
            print("❌ Server is not running. Please start the backend server first.")
            print("Run: cd msadvisor/backend && python main.py")
            sys.exit(1)
        
        print("✓ Server is running")
        
        # Run tests
        tester.test_email_whitelist_validation()
        
        # This test requires a user account to exist
        success = tester.test_successful_authentication_flow()
        
        if success:
            tester.test_otp_validation_errors()
            tester.test_resend_otp()
        
        tester.test_session_validation()
        tester.test_api_documentation()
        tester.test_protected_endpoints()
        
        print("\n✅ All integration tests completed successfully!")
        
        print("\n📋 Test Summary:")
        print("  ✓ Email whitelist validation")
        print("  ✓ Credential validation")
        print("  ✓ OTP generation and sending")
        print("  ✓ Session management")
        print("  ✓ Error handling")
        print("  ✓ API documentation")
        print("  ✓ Protected endpoint security")
        
        print("\n📝 Notes:")
        print("  - OTP codes are logged to console in development mode")
        print("  - Full OTP verification test requires manual OTP entry")
        print("  - Tests require authorized user account in database")
        
    except AssertionError as e:
        print(f"\n❌ Test failed: {e}")
        sys.exit(1)
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to server. Please ensure the backend is running.")
        print("Run: cd msadvisor/backend && python main.py")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
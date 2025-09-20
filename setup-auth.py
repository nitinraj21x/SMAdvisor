#!/usr/bin/env python3
"""
MSAdvisor Authentication Setup Script
This script helps set up the authentication system for MSAdvisor.
"""

import os
import subprocess
import sys
from pathlib import Path

def run_command(command, cwd=None):
    """Run a shell command and return success status"""
    try:
        result = subprocess.run(command, shell=True, cwd=cwd, check=True, 
                              capture_output=True, text=True)
        print(f"✓ {command}")
        return True
    except subprocess.CalledProcessError as e:
        print(f"✗ {command}")
        print(f"Error: {e.stderr}")
        return False

def main():
    print("🔐 MSAdvisor Authentication Setup")
    print("=" * 40)
    
    # Check if we're in the right directory
    if not Path("backend/main.py").exists():
        print("❌ Please run this script from the msadvisor root directory")
        sys.exit(1)
    
    print("\n📦 Installing backend dependencies...")
    if not run_command("pip install -r requirements.txt", cwd="backend"):
        print("❌ Failed to install backend dependencies")
        sys.exit(1)
    
    print("\n📦 Installing frontend dependencies...")
    if not run_command("npm install", cwd="frontend"):
        print("❌ Failed to install frontend dependencies")
        sys.exit(1)
    
    print("\n🗄️  Initializing database...")
    # The database will be initialized when the backend starts
    
    print("\n🔑 Generating secret key...")
    import secrets
    secret_key = secrets.token_urlsafe(32)
    
    # Create .env file for backend
    env_content = f"""# MSAdvisor Environment Variables
SECRET_KEY={secret_key}
DATABASE_URL=sqlite:///./msadvisor.db
"""
    
    with open("backend/.env", "w") as f:
        f.write(env_content)
    
    print("✓ Created backend/.env with secure secret key")
    
    print("\n🚀 Setup complete!")
    print("\nTo start the application:")
    print("1. Backend: cd backend && uvicorn main:app --reload")
    print("2. Frontend: cd frontend && npm run dev")
    print("\nDefault URLs:")
    print("- Frontend: http://localhost:5173")
    print("- Backend API: http://localhost:8000")
    print("- API Docs: http://localhost:8000/docs")
    
    print("\n🔐 Authentication Features:")
    print("- User registration and login")
    print("- JWT token-based authentication")
    print("- Protected API endpoints")
    print("- Secure password hashing")
    print("- Session management")

if __name__ == "__main__":
    main()
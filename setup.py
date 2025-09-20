#!/usr/bin/env python3
"""
MSAdvisor Setup Script
Initializes the database and installs dependencies
"""

import subprocess
import sys
import sqlite3
from pathlib import Path

def run_command(command, cwd=None):
    """Run a shell command and return the result"""
    try:
        result = subprocess.run(command, shell=True, cwd=cwd, check=True, 
                              capture_output=True, text=True)
        print(f"✓ {command}")
        return result.stdout
    except subprocess.CalledProcessError as e:
        print(f"✗ {command}")
        print(f"Error: {e.stderr}")
        return None

def setup_backend():
    """Setup backend dependencies and database"""
    print("\n🔧 Setting up backend...")
    
    # Install Python dependencies
    backend_dir = Path("backend")
    if not run_command("pip install -r requirements.txt", cwd=backend_dir):
        print("Failed to install backend dependencies")
        return False
    
    # Initialize database
    db_path = backend_dir / "msadvisor.db"
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Create tables
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS ohlcv (
                ticker TEXT,
                date TEXT,
                open REAL,
                high REAL,
                low REAL,
                close REAL,
                volume INTEGER,
                created_at TEXT,
                PRIMARY KEY (ticker, date)
            )
        """)
        
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS companies (
                ticker TEXT PRIMARY KEY,
                name TEXT,
                sector TEXT,
                industry TEXT,
                market_cap REAL,
                pe_ratio REAL,
                pb_ratio REAL,
                dividend_yield REAL,
                week_52_high REAL,
                week_52_low REAL,
                updated_at TEXT
            )
        """)
        
        conn.commit()
        conn.close()
        print("✓ Database initialized")
        return True
        
    except Exception as e:
        print(f"✗ Database setup failed: {e}")
        return False

def setup_frontend():
    """Setup frontend dependencies"""
    print("\n🎨 Setting up frontend...")
    
    frontend_dir = Path("frontend")
    if not run_command("npm install", cwd=frontend_dir):
        print("Failed to install frontend dependencies")
        return False
    
    return True

def main():
    """Main setup function"""
    print("🚀 MSAdvisor Setup")
    print("==================")
    
    # Check if we're in the right directory
    if not Path("backend").exists() or not Path("frontend").exists():
        print("❌ Please run this script from the msadvisor root directory")
        sys.exit(1)
    
    # Setup backend
    if not setup_backend():
        print("❌ Backend setup failed")
        sys.exit(1)
    
    # Setup frontend
    if not setup_frontend():
        print("❌ Frontend setup failed")
        sys.exit(1)
    
    print("\n✅ Setup completed successfully!")
    print("\nTo start the application:")
    print("1. Backend: cd backend && uvicorn main:app --reload")
    print("2. Frontend: cd frontend && npm run dev")
    print("\nThen open http://localhost:5173 in your browser")

if __name__ == "__main__":
    main()
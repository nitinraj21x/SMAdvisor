#!/usr/bin/env python3
"""
Database migration script for enhanced authentication system.
Run this script to add the new auth_sessions and otp_codes tables to existing databases.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from auth import init_auth_db, migrate_auth_db

def main():
    """Run database migration"""
    print("Starting database migration for enhanced authentication...")
    
    try:
        # Initialize all tables (will create new ones if they don't exist)
        init_auth_db()
        print("✓ Database tables initialized successfully")
        
        # Run migration for existing databases
        migrate_auth_db()
        print("✓ Database migration completed successfully")
        
        print("\nNew tables added:")
        print("- auth_sessions: For temporary authentication sessions")
        print("- otp_codes: For OTP verification codes")
        
    except Exception as e:
        print(f"✗ Migration failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
from datetime import datetime, timedelta
from typing import Optional
import jwt
from jwt.exceptions import InvalidTokenError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import sqlite3
import os
import uuid
import random
import string
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# Security configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this-in-production-" + os.urandom(32).hex())
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Token scheme
security = HTTPBearer()

# Email whitelist service
class EmailWhitelistService:
    """Service for validating email addresses against authorized whitelist"""
    
    # Authorized email addresses
    AUTHORIZED_EMAILS = {
        "nitin.raj.25@gmail.com",
        "nitin.ghost.9@gmail.com",
        "rajan456@gmail.com"
    }
    
    @classmethod
    def is_authorized_email(cls, email: str) -> bool:
        """
        Check if an email address is in the authorized whitelist
        
        Args:
            email (str): Email address to validate
            
        Returns:
            bool: True if email is authorized, False otherwise
        """
        if not email:
            return False
        
        # Convert to lowercase for case-insensitive comparison
        email_lower = email.lower().strip()
        
        return email_lower in {email.lower() for email in cls.AUTHORIZED_EMAILS}
    
    @classmethod
    def get_authorized_emails(cls) -> set:
        """
        Get the list of authorized email addresses
        
        Returns:
            set: Set of authorized email addresses
        """
        return cls.AUTHORIZED_EMAILS.copy()
    
    @classmethod
    def validate_email_access(cls, email: str) -> dict:
        """
        Validate email access and return detailed result
        
        Args:
            email (str): Email address to validate
            
        Returns:
            dict: Validation result with success status and message
        """
        if not email:
            return {
                "success": False,
                "error": "Email address is required"
            }
        
        if cls.is_authorized_email(email):
            return {
                "success": True,
                "message": "Email address is authorized"
            }
        else:
            return {
                "success": False,
                "error": "Access denied. This email address is not authorized to access the system."
            }

# OTP service
class OtpService:
    """Service for generating, storing, and validating OTP codes"""
    
    OTP_LENGTH = 6
    OTP_EXPIRY_MINUTES = 10
    MAX_ATTEMPTS = 3
    
    @classmethod
    def generate_otp(cls) -> str:
        """
        Generate a 6-digit OTP code
        
        Returns:
            str: 6-digit numeric OTP code
        """
        return ''.join(random.choices(string.digits, k=cls.OTP_LENGTH))
    
    @classmethod
    def store_otp(cls, session_id: str, otp: str, email: str) -> bool:
        """
        Store OTP code in database with expiry timestamp
        
        Args:
            session_id (str): Session identifier
            otp (str): OTP code to store
            email (str): Email address for the OTP
            
        Returns:
            bool: True if stored successfully, False otherwise
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            # Calculate expiry time
            expires_at = (datetime.now() + timedelta(minutes=cls.OTP_EXPIRY_MINUTES)).isoformat()
            
            # Insert or replace OTP (in case of resend)
            cursor.execute("""
                INSERT OR REPLACE INTO otp_codes 
                (session_id, otp_code, email, expires_at, attempts)
                VALUES (?, ?, ?, ?, 0)
            """, (session_id, otp, email, expires_at))
            
            conn.commit()
            conn.close()
            return True
            
        except Exception as e:
            print(f"Error storing OTP: {e}")
            return False
    
    @classmethod
    def validate_otp(cls, session_id: str, otp: str) -> dict:
        """
        Validate OTP code against stored value
        
        Args:
            session_id (str): Session identifier
            otp (str): OTP code to validate
            
        Returns:
            dict: Validation result with success status and details
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            # Get stored OTP data
            cursor.execute("""
                SELECT otp_code, expires_at, attempts, email
                FROM otp_codes WHERE session_id = ?
            """, (session_id,))
            
            row = cursor.fetchone()
            
            if not row:
                conn.close()
                return {
                    "success": False,
                    "error": "Invalid session or OTP not found"
                }
            
            stored_otp, expires_at, attempts, email = row
            
            # Check if OTP has expired
            if datetime.now().isoformat() > expires_at:
                # Clean up expired OTP
                cursor.execute("DELETE FROM otp_codes WHERE session_id = ?", (session_id,))
                conn.commit()
                conn.close()
                return {
                    "success": False,
                    "error": "OTP has expired. Please request a new one."
                }
            
            # Check if too many attempts
            if attempts >= cls.MAX_ATTEMPTS:
                # Clean up OTP after max attempts
                cursor.execute("DELETE FROM otp_codes WHERE session_id = ?", (session_id,))
                conn.commit()
                conn.close()
                return {
                    "success": False,
                    "error": "Too many failed attempts. Please request a new OTP."
                }
            
            # Increment attempt counter
            cursor.execute("""
                UPDATE otp_codes SET attempts = attempts + 1 
                WHERE session_id = ?
            """, (session_id,))
            
            # Validate OTP
            if stored_otp == otp:
                # OTP is valid - clean up
                cursor.execute("DELETE FROM otp_codes WHERE session_id = ?", (session_id,))
                conn.commit()
                conn.close()
                return {
                    "success": True,
                    "message": "OTP validated successfully",
                    "email": email
                }
            else:
                # OTP is invalid
                conn.commit()
                conn.close()
                remaining_attempts = cls.MAX_ATTEMPTS - (attempts + 1)
                return {
                    "success": False,
                    "error": f"Invalid OTP code. {remaining_attempts} attempts remaining.",
                    "remaining_attempts": remaining_attempts
                }
                
        except Exception as e:
            print(f"Error validating OTP: {e}")
            return {
                "success": False,
                "error": "An error occurred while validating OTP"
            }
    
    @classmethod
    def clear_otp(cls, session_id: str) -> bool:
        """
        Clear OTP code from database
        
        Args:
            session_id (str): Session identifier
            
        Returns:
            bool: True if cleared successfully, False otherwise
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            cursor.execute("DELETE FROM otp_codes WHERE session_id = ?", (session_id,))
            
            conn.commit()
            conn.close()
            return True
            
        except Exception as e:
            print(f"Error clearing OTP: {e}")
            return False
    
    @classmethod
    def get_otp_info(cls, session_id: str) -> Optional[dict]:
        """
        Get OTP information for a session
        
        Args:
            session_id (str): Session identifier
            
        Returns:
            dict: OTP information or None if not found
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            cursor.execute("""
                SELECT email, created_at, expires_at, attempts
                FROM otp_codes WHERE session_id = ?
            """, (session_id,))
            
            row = cursor.fetchone()
            conn.close()
            
            if row:
                return {
                    "email": row[0],
                    "created_at": row[1],
                    "expires_at": row[2],
                    "attempts": row[3],
                    "is_expired": datetime.now().isoformat() > row[2]
                }
            
            return None
            
        except Exception as e:
            print(f"Error getting OTP info: {e}")
            return None

# Email service
class EmailService:
    """Service for sending OTP codes via email"""
    
    # Email configuration from environment variables
    SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@msadvisor.com")
    FROM_NAME = os.getenv("FROM_NAME", "MSAdvisor Security")
    
    @classmethod
    def _create_otp_email(cls, otp: str, recipient_email: str) -> MIMEMultipart:
        """
        Create OTP email message
        
        Args:
            otp (str): OTP code to send
            recipient_email (str): Recipient email address
            
        Returns:
            MIMEMultipart: Email message object
        """
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "MSAdvisor - Your Login Verification Code"
        msg["From"] = f"{cls.FROM_NAME} <{cls.FROM_EMAIL}>"
        msg["To"] = recipient_email
        
        # Create HTML and text versions
        text_content = f"""
MSAdvisor Security Verification

Your verification code is: {otp}

This code will expire in 10 minutes.

If you did not request this code, please ignore this email.

Best regards,
MSAdvisor Security Team
        """.strip()
        
        html_content = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>MSAdvisor - Verification Code</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">MSAdvisor</h1>
        <p style="color: #f0f0f0; margin: 10px 0 0 0; font-size: 16px;">Security Verification</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #ddd;">
        <h2 style="color: #333; margin-top: 0;">Your Verification Code</h2>
        
        <div style="background: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; border: 2px solid #667eea;">
            <p style="margin: 0 0 10px 0; font-size: 16px; color: #666;">Your verification code is:</p>
            <div style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                {otp}
            </div>
        </div>
        
        <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 6px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>⏰ Important:</strong> This code will expire in <strong>10 minutes</strong>.
            </p>
        </div>
        
        <p style="color: #666; font-size: 14px; margin: 20px 0;">
            Enter this code in the MSAdvisor application to complete your login.
        </p>
        
        <div style="background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 6px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #721c24; font-size: 14px;">
                <strong>🔒 Security Notice:</strong> If you did not request this verification code, please ignore this email. 
                Your account security has not been compromised.
            </p>
        </div>
        
        <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
        
        <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
            This is an automated message from MSAdvisor Security System.<br>
            Please do not reply to this email.
        </p>
    </div>
</body>
</html>
        """.strip()
        
        # Attach both versions
        text_part = MIMEText(text_content, "plain")
        html_part = MIMEText(html_content, "html")
        
        msg.attach(text_part)
        msg.attach(html_part)
        
        return msg
    
    @classmethod
    def send_otp_email(cls, email: str, otp: str) -> dict:
        """
        Send OTP code via email
        
        Args:
            email (str): Recipient email address
            otp (str): OTP code to send
            
        Returns:
            dict: Result with success status and message
        """
        # Check if email configuration is available
        if not cls.SMTP_USERNAME or not cls.SMTP_PASSWORD:
            # For development/testing - log OTP instead of sending email
            print(f"[EMAIL SERVICE] OTP for {email}: {otp}")
            return {
                "success": True,
                "message": f"OTP sent to {email} (development mode)",
                "development_mode": True
            }
        
        try:
            # Create email message
            msg = cls._create_otp_email(otp, email)
            
            # Connect to SMTP server
            server = smtplib.SMTP(cls.SMTP_SERVER, cls.SMTP_PORT)
            server.starttls()  # Enable encryption
            server.login(cls.SMTP_USERNAME, cls.SMTP_PASSWORD)
            
            # Send email
            text = msg.as_string()
            server.sendmail(cls.FROM_EMAIL, email, text)
            server.quit()
            
            return {
                "success": True,
                "message": f"OTP sent successfully to {email}"
            }
            
        except smtplib.SMTPAuthenticationError:
            print(f"[EMAIL SERVICE] SMTP Authentication failed")
            return {
                "success": False,
                "error": "Email service authentication failed"
            }
        except smtplib.SMTPRecipientsRefused:
            print(f"[EMAIL SERVICE] Recipient refused: {email}")
            return {
                "success": False,
                "error": "Invalid recipient email address"
            }
        except smtplib.SMTPException as e:
            print(f"[EMAIL SERVICE] SMTP error: {e}")
            return {
                "success": False,
                "error": "Failed to send email due to server error"
            }
        except Exception as e:
            print(f"[EMAIL SERVICE] Unexpected error: {e}")
            return {
                "success": False,
                "error": "An unexpected error occurred while sending email"
            }
    
    @classmethod
    def test_email_configuration(cls) -> dict:
        """
        Test email service configuration
        
        Returns:
            dict: Configuration test result
        """
        if not cls.SMTP_USERNAME or not cls.SMTP_PASSWORD:
            return {
                "success": False,
                "message": "Email service running in development mode (no SMTP credentials)",
                "development_mode": True,
                "config": {
                    "smtp_server": cls.SMTP_SERVER,
                    "smtp_port": cls.SMTP_PORT,
                    "from_email": cls.FROM_EMAIL,
                    "has_credentials": False
                }
            }
        
        try:
            # Test SMTP connection
            server = smtplib.SMTP(cls.SMTP_SERVER, cls.SMTP_PORT)
            server.starttls()
            server.login(cls.SMTP_USERNAME, cls.SMTP_PASSWORD)
            server.quit()
            
            return {
                "success": True,
                "message": "Email service configuration is valid",
                "development_mode": False,
                "config": {
                    "smtp_server": cls.SMTP_SERVER,
                    "smtp_port": cls.SMTP_PORT,
                    "from_email": cls.FROM_EMAIL,
                    "has_credentials": True
                }
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Email service configuration test failed: {str(e)}",
                "development_mode": False,
                "config": {
                    "smtp_server": cls.SMTP_SERVER,
                    "smtp_port": cls.SMTP_PORT,
                    "from_email": cls.FROM_EMAIL,
                    "has_credentials": True
                }
            }

# Validation utilities
class ValidationUtils:
    """Utility functions for input validation"""
    
    @staticmethod
    def validate_otp_format(otp: str) -> bool:
        """Validate OTP format (6 digits)"""
        return otp and len(otp) == 6 and otp.isdigit()
    
    @staticmethod
    def validate_session_id_format(session_id: str) -> bool:
        """Validate session ID format (UUID)"""
        try:
            uuid.UUID(session_id)
            return True
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_email_format(email: str) -> bool:
        """Basic email format validation"""
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return bool(re.match(pattern, email)) if email else False
    
    @staticmethod
    def sanitize_input(text: str, max_length: int = 255) -> str:
        """Sanitize text input"""
        if not text:
            return ""
        return text.strip()[:max_length]

# Error handling utilities
class AuthErrorHandler:
    """Centralized error handling for authentication"""
    
    @staticmethod
    def handle_validation_error(field: str, message: str) -> dict:
        """Handle validation errors"""
        return {
            "success": False,
            "error": f"Validation error in {field}: {message}",
            "error_type": "validation_error"
        }
    
    @staticmethod
    def handle_authentication_error(message: str = "Authentication failed") -> dict:
        """Handle authentication errors"""
        return {
            "success": False,
            "error": message,
            "error_type": "authentication_error"
        }
    
    @staticmethod
    def handle_session_error(message: str = "Session error") -> dict:
        """Handle session-related errors"""
        return {
            "success": False,
            "error": message,
            "error_type": "session_error"
        }
    
    @staticmethod
    def handle_otp_error(message: str = "OTP verification failed") -> dict:
        """Handle OTP-related errors"""
        return {
            "success": False,
            "error": message,
            "error_type": "otp_error"
        }
    
    @staticmethod
    def handle_system_error(message: str = "System error occurred") -> dict:
        """Handle system/internal errors"""
        return {
            "success": False,
            "error": message,
            "error_type": "system_error"
        }

# Session management service
class SessionService:
    """Service for managing temporary authentication sessions"""
    
    SESSION_EXPIRY_MINUTES = 15
    
    @classmethod
    def create_session(cls, username: str) -> str:
        """
        Create a new authentication session
        
        Args:
            username (str): Username for the session
            
        Returns:
            str: Session ID
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            # Generate unique session ID
            session_id = str(uuid.uuid4())
            
            # Calculate expiry time
            expires_at = (datetime.now() + timedelta(minutes=cls.SESSION_EXPIRY_MINUTES)).isoformat()
            
            # Insert session
            cursor.execute("""
                INSERT INTO auth_sessions (id, username, expires_at)
                VALUES (?, ?, ?)
            """, (session_id, username, expires_at))
            
            conn.commit()
            conn.close()
            
            return session_id
            
        except Exception as e:
            print(f"Error creating session: {e}")
            return None
    
    @classmethod
    def get_session(cls, session_id: str) -> Optional[dict]:
        """
        Get session data by session ID
        
        Args:
            session_id (str): Session identifier
            
        Returns:
            dict: Session data or None if not found/expired
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            cursor.execute("""
                SELECT username, created_at, expires_at, completed
                FROM auth_sessions WHERE id = ?
            """, (session_id,))
            
            row = cursor.fetchone()
            
            if not row:
                conn.close()
                return None
            
            username, created_at, expires_at, completed = row
            
            # Check if session has expired
            if datetime.now().isoformat() > expires_at:
                # Clean up expired session
                cursor.execute("DELETE FROM auth_sessions WHERE id = ?", (session_id,))
                conn.commit()
                conn.close()
                return None
            
            conn.close()
            
            return {
                "session_id": session_id,
                "username": username,
                "created_at": created_at,
                "expires_at": expires_at,
                "completed": bool(completed),
                "is_expired": False
            }
            
        except Exception as e:
            print(f"Error getting session: {e}")
            return None
    
    @classmethod
    def complete_session(cls, session_id: str) -> bool:
        """
        Mark session as completed
        
        Args:
            session_id (str): Session identifier
            
        Returns:
            bool: True if marked successfully, False otherwise
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            cursor.execute("""
                UPDATE auth_sessions SET completed = 1 
                WHERE id = ? AND expires_at > ?
            """, (session_id, datetime.now().isoformat()))
            
            rows_affected = cursor.rowcount
            conn.commit()
            conn.close()
            
            return rows_affected > 0
            
        except Exception as e:
            print(f"Error completing session: {e}")
            return False
    
    @classmethod
    def clear_session(cls, session_id: str) -> bool:
        """
        Clear session from database
        
        Args:
            session_id (str): Session identifier
            
        Returns:
            bool: True if cleared successfully, False otherwise
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            cursor.execute("DELETE FROM auth_sessions WHERE id = ?", (session_id,))
            
            rows_affected = cursor.rowcount
            conn.commit()
            conn.close()
            
            return rows_affected > 0
            
        except Exception as e:
            print(f"Error clearing session: {e}")
            return False
    
    @classmethod
    def cleanup_expired_sessions(cls) -> int:
        """
        Clean up all expired sessions and their associated OTP codes
        
        Returns:
            int: Number of sessions cleaned up
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            current_time = datetime.now().isoformat()
            
            # Get expired session IDs first
            cursor.execute("""
                SELECT id FROM auth_sessions WHERE expires_at < ?
            """, (current_time,))
            
            expired_sessions = [row[0] for row in cursor.fetchall()]
            
            if expired_sessions:
                # Delete associated OTP codes first (due to foreign key constraint)
                placeholders = ','.join('?' * len(expired_sessions))
                cursor.execute(f"""
                    DELETE FROM otp_codes WHERE session_id IN ({placeholders})
                """, expired_sessions)
                
                # Delete expired sessions
                cursor.execute(f"""
                    DELETE FROM auth_sessions WHERE id IN ({placeholders})
                """, expired_sessions)
            
            conn.commit()
            conn.close()
            
            return len(expired_sessions)
            
        except Exception as e:
            print(f"Error cleaning up expired sessions: {e}")
            return 0
    
    @classmethod
    def get_session_stats(cls) -> dict:
        """
        Get statistics about current sessions
        
        Returns:
            dict: Session statistics
        """
        try:
            conn = sqlite3.connect("msadvisor.db")
            cursor = conn.cursor()
            
            current_time = datetime.now().isoformat()
            
            # Count active sessions
            cursor.execute("""
                SELECT COUNT(*) FROM auth_sessions 
                WHERE expires_at > ? AND completed = 0
            """, (current_time,))
            active_sessions = cursor.fetchone()[0]
            
            # Count completed sessions
            cursor.execute("""
                SELECT COUNT(*) FROM auth_sessions 
                WHERE expires_at > ? AND completed = 1
            """, (current_time,))
            completed_sessions = cursor.fetchone()[0]
            
            # Count expired sessions
            cursor.execute("""
                SELECT COUNT(*) FROM auth_sessions 
                WHERE expires_at <= ?
            """, (current_time,))
            expired_sessions = cursor.fetchone()[0]
            
            # Count total OTP codes
            cursor.execute("SELECT COUNT(*) FROM otp_codes")
            total_otp_codes = cursor.fetchone()[0]
            
            conn.close()
            
            return {
                "active_sessions": active_sessions,
                "completed_sessions": completed_sessions,
                "expired_sessions": expired_sessions,
                "total_otp_codes": total_otp_codes,
                "session_expiry_minutes": cls.SESSION_EXPIRY_MINUTES
            }
            
        except Exception as e:
            print(f"Error getting session stats: {e}")
            return {
                "active_sessions": 0,
                "completed_sessions": 0,
                "expired_sessions": 0,
                "total_otp_codes": 0,
                "session_expiry_minutes": cls.SESSION_EXPIRY_MINUTES
            }

# Pydantic models
class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# Enhanced authentication models
class LoginStep1Request(BaseModel):
    username: str
    password: str
    
    class Config:
        schema_extra = {
            "example": {
                "username": "nitin.raj.25@gmail.com",
                "password": "your_password"
            }
        }

class LoginStep1Response(BaseModel):
    success: bool
    session_id: str
    message: str

class LoginStep2Request(BaseModel):
    session_id: str
    otp_code: str
    
    class Config:
        schema_extra = {
            "example": {
                "session_id": "uuid-session-id",
                "otp_code": "123456"
            }
        }

class OtpResendRequest(BaseModel):
    session_id: str
    
    class Config:
        schema_extra = {
            "example": {
                "session_id": "uuid-session-id"
            }
        }

class User(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str] = None
    is_active: bool = True
    created_at: str

class UserInDB(User):
    hashed_password: str

# Database functions
def init_auth_db():
    """Initialize authentication tables"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            full_name TEXT,
            hashed_password TEXT NOT NULL,
            is_active BOOLEAN DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Create auth_sessions table for temporary authentication sessions
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS auth_sessions (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            expires_at TEXT NOT NULL,
            completed BOOLEAN DEFAULT 0
        )
    """)
    
    # Create otp_codes table for OTP verification
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS otp_codes (
            session_id TEXT PRIMARY KEY,
            otp_code TEXT NOT NULL,
            email TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            expires_at TEXT NOT NULL,
            attempts INTEGER DEFAULT 0,
            FOREIGN KEY (session_id) REFERENCES auth_sessions(id)
        )
    """)
    
    conn.commit()
    conn.close()

def get_user_by_username(username: str) -> Optional[UserInDB]:
    """Get user by username from database"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, username, email, full_name, hashed_password, is_active, created_at
        FROM users WHERE username = ?
    """, (username,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return UserInDB(
            id=row[0],
            username=row[1],
            email=row[2],
            full_name=row[3],
            hashed_password=row[4],
            is_active=bool(row[5]),
            created_at=row[6]
        )
    return None

def get_user_by_email(email: str) -> Optional[UserInDB]:
    """Get user by email from database"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, username, email, full_name, hashed_password, is_active, created_at
        FROM users WHERE email = ?
    """, (email,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return UserInDB(
            id=row[0],
            username=row[1],
            email=row[2],
            full_name=row[3],
            hashed_password=row[4],
            is_active=bool(row[5]),
            created_at=row[6]
        )
    return None

def create_user(user: UserCreate) -> User:
    """Create a new user in database"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    hashed_password = get_password_hash(user.password)
    
    cursor.execute("""
        INSERT INTO users (username, email, full_name, hashed_password)
        VALUES (?, ?, ?, ?)
    """, (user.username, user.email, user.full_name, hashed_password))
    
    user_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return User(
        id=user_id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        is_active=True,
        created_at=datetime.now().isoformat()
    )

def migrate_auth_db():
    """Migrate existing database to include new authentication tables"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    # Check if auth_sessions table exists
    cursor.execute("""
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='auth_sessions'
    """)
    if not cursor.fetchone():
        cursor.execute("""
            CREATE TABLE auth_sessions (
                id TEXT PRIMARY KEY,
                username TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                expires_at TEXT NOT NULL,
                completed BOOLEAN DEFAULT 0
            )
        """)
    
    # Check if otp_codes table exists
    cursor.execute("""
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='otp_codes'
    """)
    if not cursor.fetchone():
        cursor.execute("""
            CREATE TABLE otp_codes (
                session_id TEXT PRIMARY KEY,
                otp_code TEXT NOT NULL,
                email TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                expires_at TEXT NOT NULL,
                attempts INTEGER DEFAULT 0,
                FOREIGN KEY (session_id) REFERENCES auth_sessions(id)
            )
        """)
    
    conn.commit()
    conn.close()

def cleanup_expired_sessions():
    """Clean up expired authentication sessions and OTP codes"""
    conn = sqlite3.connect("msadvisor.db")
    cursor = conn.cursor()
    
    current_time = datetime.now().isoformat()
    
    # Delete expired OTP codes first (due to foreign key constraint)
    cursor.execute("""
        DELETE FROM otp_codes WHERE expires_at < ?
    """, (current_time,))
    
    # Delete expired sessions
    cursor.execute("""
        DELETE FROM auth_sessions WHERE expires_at < ?
    """, (current_time,))
    
    conn.commit()
    conn.close()

# Password utilities
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """Hash a password"""
    return pwd_context.hash(password)

def authenticate_user(username: str, password: str) -> Optional[UserInDB]:
    """Authenticate user with username and password"""
    user = get_user_by_username(username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

# JWT utilities
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    """Get current user from JWT token"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except InvalidTokenError:
        raise credentials_exception
    
    user = get_user_by_username(username=token_data.username)
    if user is None:
        raise credentials_exception
    
    return User(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        created_at=user.created_at
    )

async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """Get current active user"""
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user
# Security configuration and enhancements for MSAdvisor
import os
import logging
import secrets
from typing import List
from fastapi import Request
from datetime import datetime

class SecurityConfig:
    """Security configuration settings"""
    
    # JWT Configuration
    SECRET_KEY: str = os.getenv("SECRET_KEY", secrets.token_urlsafe(32))
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # CORS Configuration
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:5175", 
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5175",
        "http://127.0.0.1:3000"
    ]
    
    # Rate Limiting
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "5"))
    RATE_LIMIT_WINDOW: int = int(os.getenv("RATE_LIMIT_WINDOW", "300"))
    
    # Email Whitelist
    EMAIL_WHITELIST: List[str] = [
        'nitin.raj.25@gmail.com',
        'nitin.ghost.9@gmail.com', 
        'rajan456@gmail.com'
    ]
    
    # Security Headers
    SECURITY_HEADERS = {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY", 
        "X-XSS-Protection": "1; mode=block",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
    }

class SecurityLogger:
    """Security event logging"""
    
    def __init__(self):
        self.logger = logging.getLogger("security")
        self.logger.setLevel(logging.INFO)
        
        # Create file handler
        handler = logging.FileHandler("security.log")
        formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        handler.setFormatter(formatter)
        self.logger.addHandler(handler)
    
    def log_login_attempt(self, username: str, client_ip: str, success: bool):
        """Log login attempts"""
        status = "SUCCESS" if success else "FAILED"
        self.logger.info(f"Login {status}: {username} from {client_ip}")
    
    def log_api_access(self, endpoint: str, client_ip: str, user: str = None):
        """Log API access"""
        user_info = f" by {user}" if user else ""
        self.logger.info(f"API Access: {endpoint} from {client_ip}{user_info}")
    
    def log_security_event(self, event: str, details: str, client_ip: str):
        """Log security events"""
        self.logger.warning(f"Security Event: {event} - {details} from {client_ip}")
    
    def log_rate_limit(self, client_ip: str, endpoint: str):
        """Log rate limiting events"""
        self.logger.warning(f"Rate Limit Exceeded: {endpoint} from {client_ip}")

def get_client_ip(request: Request) -> str:
    """Get client IP address with security considerations"""
    # Check for forwarded headers (be careful with these in production)
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        # Take the first IP (leftmost) as it's the original client
        return forwarded_for.split(",")[0].strip()
    
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    
    # Fallback to direct connection IP
    return request.client.host if request.client else "unknown"

def add_security_headers(response, headers: dict = None):
    """Add security headers to response"""
    headers = headers or SecurityConfig.SECURITY_HEADERS
    for header, value in headers.items():
        response.headers[header] = value
    return response

def validate_input_length(value: str, max_length: int = 1000) -> bool:
    """Validate input length to prevent DoS"""
    return len(value) <= max_length

def sanitize_filename(filename: str) -> str:
    """Sanitize filename for security"""
    import re
    # Remove any non-alphanumeric characters except dots and hyphens
    return re.sub(r'[^a-zA-Z0-9.-]', '_', filename)

class SecurityMiddleware:
    """Security middleware for additional protection"""
    
    def __init__(self):
        self.security_logger = SecurityLogger()
    
    async def __call__(self, request: Request, call_next):
        """Process request with security checks"""
        client_ip = get_client_ip(request)
        start_time = datetime.now()
        
        # Log the request
        self.security_logger.log_api_access(
            str(request.url.path), 
            client_ip
        )
        
        # Check for suspicious patterns
        self.check_suspicious_patterns(request, client_ip)
        
        # Process the request
        response = await call_next(request)
        
        # Add security headers
        response = add_security_headers(response)
        
        # Log slow requests (potential DoS)
        process_time = (datetime.now() - start_time).total_seconds()
        if process_time > 5.0:
            self.security_logger.log_security_event(
                "Slow Request",
                f"Request took {process_time:.2f}s",
                client_ip
            )
        
        return response
    
    def check_suspicious_patterns(self, request: Request, client_ip: str):
        """Check for suspicious request patterns"""
        url_path = str(request.url.path).lower()
        
        # Check for common attack patterns
        suspicious_patterns = [
            '../', '..\\', '/etc/', '/proc/', 'cmd.exe', 'powershell',
            '<script', 'javascript:', 'vbscript:', 'onload=', 'onerror=',
            'union select', 'drop table', 'insert into', 'delete from'
        ]
        
        for pattern in suspicious_patterns:
            if pattern in url_path:
                self.security_logger.log_security_event(
                    "Suspicious Pattern",
                    f"Pattern '{pattern}' detected in URL",
                    client_ip
                )
                break

# Security utility functions
def generate_secure_token(length: int = 32) -> str:
    """Generate a cryptographically secure random token"""
    return secrets.token_urlsafe(length)

def is_safe_redirect_url(url: str, allowed_hosts: List[str]) -> bool:
    """Check if redirect URL is safe"""
    from urllib.parse import urlparse
    
    parsed = urlparse(url)
    
    # Only allow relative URLs or URLs to allowed hosts
    if not parsed.netloc:  # Relative URL
        return True
    
    return parsed.netloc in allowed_hosts

def hash_sensitive_data(data: str) -> str:
    """Hash sensitive data for logging"""
    import hashlib
    return hashlib.sha256(data.encode()).hexdigest()[:8]

# Initialize security components
security_config = SecurityConfig()
security_logger = SecurityLogger()
security_middleware = SecurityMiddleware()

# Export for use in main.py
__all__ = [
    'SecurityConfig',
    'SecurityLogger', 
    'SecurityMiddleware',
    'security_config',
    'security_logger',
    'security_middleware',
    'get_client_ip',
    'add_security_headers',
    'validate_input_length',
    'sanitize_filename',
    'generate_secure_token',
    'is_safe_redirect_url',
    'hash_sensitive_data'
]
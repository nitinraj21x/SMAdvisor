# Security Guide - MSAdvisor

## 🔒 Security Overview

This guide addresses security considerations for running MSAdvisor locally and provides recommendations for production deployment.

## 🏠 Localhost Security Assessment

### Current Security Level: **MODERATE** ✅

Running MSAdvisor on localhost (127.0.0.1) provides several built-in security protections:

#### ✅ **Protected by Default**
- **Network Isolation**: Only accessible from your local machine
- **Firewall Protection**: Windows Firewall blocks external access by default
- **No Public Exposure**: Not accessible from the internet
- **Authentication Required**: JWT-based user authentication
- **Email Whitelist**: Only authorized emails can register/login

#### ⚠️ **Potential Risks**
- **Local Malware**: Malicious software on your machine could access the API
- **Browser Extensions**: Malicious extensions could potentially access localhost
- **Other Local Applications**: Other apps on your machine could make requests
- **Development Mode**: Some security features may be relaxed

## 🛡️ Current Security Features

### 1. **Authentication & Authorization**
```python
# JWT-based authentication
- Access tokens with expiration
- Email whitelist validation
- Password hashing (bcrypt)
- Protected API endpoints
```

### 2. **Rate Limiting**
```python
# Built-in rate limiting
- 5 login attempts per 5 minutes per IP
- Prevents brute force attacks
- Automatic cleanup of old requests
```

### 3. **CORS Protection**
```python
# Controlled cross-origin requests
- Only specific origins allowed
- Credentials required for requests
- Headers and methods restricted
```

### 4. **Input Validation**
```python
# Pydantic models for data validation
- Type checking on all inputs
- SQL injection prevention
- XSS protection through validation
```

### 5. **Database Security**
```python
# SQLite with parameterized queries
- No direct SQL injection possible
- Hashed passwords storage
- Session management
```

## 🔧 Enhanced Security Recommendations

### 1. **Environment Variables**
Create a `.env` file for sensitive configuration:

```bash
# .env file
SECRET_KEY=your-super-secret-jwt-key-here
DATABASE_URL=sqlite:///./msadvisor.db
ALLOWED_ORIGINS=http://localhost:5175,http://localhost:5173
EMAIL_WHITELIST=your-email@domain.com,another@domain.com
```

### 2. **HTTPS for Production**
```python
# For production deployment
app.add_middleware(
    HTTPSRedirectMiddleware
)

# Use SSL certificates
uvicorn.run(
    app, 
    host="0.0.0.0", 
    port=443,
    ssl_keyfile="./key.pem",
    ssl_certfile="./cert.pem"
)
```

### 3. **Additional Security Headers**
```python
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware

# Add security headers
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response
```

### 4. **Logging & Monitoring**
```python
import logging

# Set up security logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('security.log'),
        logging.StreamHandler()
    ]
)

# Log security events
logger = logging.getLogger("security")
logger.info(f"Login attempt from {client_ip}")
```

## 🚨 Security Checklist

### ✅ **Currently Implemented**
- [x] JWT Authentication
- [x] Password hashing
- [x] Email whitelist
- [x] Rate limiting
- [x] CORS protection
- [x] Input validation
- [x] Parameterized queries
- [x] Session management

### 🔄 **Recommended Additions**
- [ ] Environment variables for secrets
- [ ] Security headers middleware
- [ ] Request logging
- [ ] IP whitelisting (optional)
- [ ] API key authentication (for automation)
- [ ] Request size limits
- [ ] File upload restrictions

### 🎯 **Production Requirements**
- [ ] HTTPS/SSL certificates
- [ ] Reverse proxy (nginx/Apache)
- [ ] Database encryption
- [ ] Regular security updates
- [ ] Backup encryption
- [ ] Monitoring & alerting

## 🌐 Network Security

### **Localhost (Current Setup)**
```
Your Computer
├── Frontend (Port 5175) ✅ Secure
├── Backend (Port 8000) ✅ Secure
└── Database (SQLite) ✅ Secure
```

### **Production Deployment**
```
Internet → Firewall → Load Balancer → Web Server → Application
                                                  └── Database
```

## 🔍 Vulnerability Assessment

### **Low Risk** 🟢
- **SQL Injection**: Protected by parameterized queries
- **XSS**: Protected by input validation
- **CSRF**: Protected by JWT tokens
- **Brute Force**: Protected by rate limiting

### **Medium Risk** 🟡
- **Local Access**: Other local apps could potentially access
- **Browser Security**: Depends on browser security
- **Dependency Vulnerabilities**: Regular updates needed

### **High Risk** 🔴
- **Malware**: If system is compromised, app is vulnerable
- **Physical Access**: If someone has access to your computer
- **Development Secrets**: Hardcoded secrets in development

## 🛠️ Security Hardening Steps

### 1. **Immediate Actions**
```bash
# Update all dependencies
pip install --upgrade -r requirements.txt
npm audit fix

# Change default passwords
# Review email whitelist
# Enable Windows Firewall
```

### 2. **Configuration Security**
```python
# backend/config.py
import os
from typing import List

class SecurityConfig:
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-this-in-production")
    ALLOWED_ORIGINS: List[str] = os.getenv("ALLOWED_ORIGINS", "").split(",")
    EMAIL_WHITELIST: List[str] = os.getenv("EMAIL_WHITELIST", "").split(",")
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "5"))
    RATE_LIMIT_WINDOW: int = int(os.getenv("RATE_LIMIT_WINDOW", "300"))
```

### 3. **Monitoring Setup**
```python
# Add to main.py
import time
from collections import defaultdict

# Security event tracking
security_events = defaultdict(list)

@app.middleware("http")
async def security_monitoring(request: Request, call_next):
    start_time = time.time()
    client_ip = get_client_ip(request)
    
    # Log request
    logger.info(f"Request: {request.method} {request.url} from {client_ip}")
    
    response = await call_next(request)
    
    # Log response time
    process_time = time.time() - start_time
    if process_time > 5.0:  # Slow request
        logger.warning(f"Slow request: {process_time:.2f}s for {request.url}")
    
    return response
```

## 📋 Security Maintenance

### **Daily**
- Monitor logs for suspicious activity
- Check for failed login attempts
- Verify system performance

### **Weekly**
- Review security logs
- Update dependencies if needed
- Check disk space and cleanup

### **Monthly**
- Full security audit
- Update all packages
- Review user access
- Backup verification

## 🆘 Incident Response

### **If You Suspect a Security Issue**

1. **Immediate Actions**
   - Stop the application
   - Disconnect from network if needed
   - Document what you observed

2. **Investigation**
   - Check security logs
   - Review recent changes
   - Scan for malware

3. **Recovery**
   - Update all passwords
   - Regenerate JWT secrets
   - Update all dependencies
   - Restore from clean backup if needed

## 📞 Security Resources

### **Tools for Security Testing**
- **OWASP ZAP**: Web application security scanner
- **Burp Suite**: Security testing platform
- **Nmap**: Network security scanner
- **SQLMap**: SQL injection testing

### **Security References**
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [FastAPI Security](https://fastapi.tiangolo.com/tutorial/security/)
- [React Security](https://reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml)

## ✅ Conclusion

**Your localhost setup is reasonably secure** for development and personal use. The main risks come from:

1. **Local system compromise** (malware, physical access)
2. **Development practices** (hardcoded secrets, debug mode)

For production use, implement the additional security measures outlined above, especially HTTPS, environment variables, and proper monitoring.

**Risk Level: LOW to MODERATE** for localhost development
**Recommended for: Personal use, development, testing**
**Not recommended for: Production without additional hardening**
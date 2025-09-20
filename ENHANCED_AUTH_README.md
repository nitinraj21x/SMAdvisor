# Enhanced Authentication System

## Overview

MSAdvisor now features a secure two-factor authentication system with email-based access restrictions and OTP verification.

## Features

✅ **Email Whitelist**: Access restricted to authorized email addresses only  
✅ **Two-Factor Authentication**: OTP codes sent via email after credential validation  
✅ **Rate Limiting**: Protection against brute force attacks  
✅ **Session Management**: Secure temporary sessions for authentication flow  
✅ **Professional Email Templates**: Branded OTP delivery emails  
✅ **Comprehensive Error Handling**: User-friendly error messages and validation  

## Authorized Users

Only these email addresses can access the system:
- `nitin.raj.25@gmail.com`
- `nitin.ghost.9@gmail.com`

## Authentication Flow

1. **Enter Credentials**: User enters email and password
2. **Email Validation**: System validates email against whitelist
3. **Credential Verification**: Username and password are validated
4. **OTP Generation**: 6-digit code generated and sent to email
5. **OTP Verification**: User enters OTP code to complete login
6. **Access Granted**: JWT token issued for API access

## Setup Instructions

### Backend Setup

1. **Install Dependencies**:
   ```bash
   cd msadvisor/backend
   pip install -r requirements.txt
   ```

2. **Database Migration**:
   ```bash
   python migrate_auth_db.py
   ```

3. **Email Configuration** (Optional for Production):
   ```bash
   # Copy environment template
   cp .env.example .env
   
   # Edit .env file with your SMTP settings
   SMTP_USERNAME=your-email@gmail.com
   SMTP_PASSWORD=your-app-password
   ```

4. **Start Backend**:
   ```bash
   python main.py
   ```

### Frontend Setup

1. **Install Dependencies**:
   ```bash
   cd msadvisor/frontend
   npm install
   ```

2. **Start Frontend**:
   ```bash
   npm run dev
   ```

## Development Mode

In development mode (no SMTP credentials):
- OTP codes are logged to the backend console
- Email templates are still generated but not sent
- All other functionality works normally

## Production Setup

### Email Service

For production, configure SMTP settings in `.env`:

```bash
# Gmail Example
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-16-character-app-password
FROM_EMAIL=noreply@msadvisor.com
FROM_NAME=MSAdvisor Security
```

### Security Configuration

```bash
# Generate a secure secret key
SECRET_KEY=your-very-secure-secret-key-here

# Adjust token expiry as needed
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Configure rate limiting
RATE_LIMIT_LOGIN_ATTEMPTS=5
RATE_LIMIT_LOGIN_WINDOW=300
```

## API Endpoints

### Enhanced Authentication

- `POST /auth/login-step1` - Validate credentials and send OTP
- `POST /auth/login-step2` - Verify OTP and complete login
- `POST /auth/resend-otp` - Resend OTP code
- `GET /auth/security-stats` - Security monitoring (authenticated)
- `POST /auth/cleanup` - Clean expired data (authenticated)

### Legacy Endpoints (Still Available)

- `POST /auth/register` - User registration
- `POST /auth/login` - Legacy login (now returns OTP requirement)
- `GET /auth/me` - Get current user info

## Security Features

### Rate Limiting

- **Login Attempts**: 5 attempts per 5 minutes per IP
- **OTP Resend**: 3 attempts per 10 minutes per IP
- **Automatic Cleanup**: Expired sessions and rate limit data

### Session Security

- **Temporary Sessions**: 15-minute expiry for authentication flow
- **OTP Expiry**: 10-minute window for OTP codes
- **Attempt Tracking**: Maximum 3 OTP validation attempts
- **Automatic Cleanup**: Expired sessions and OTPs removed automatically

### Email Security

- **Whitelist Validation**: Server-side enforcement of authorized emails
- **Professional Templates**: Branded emails to prevent phishing concerns
- **Security Warnings**: Clear expiry and security notices in emails

## Testing

### Integration Tests

Run comprehensive authentication tests:

```bash
cd msadvisor/backend
python test_auth_integration.py
```

### Manual Testing

1. **Start the backend server**
2. **Open frontend application**
3. **Try logging in with authorized email**
4. **Check console for OTP code (development mode)**
5. **Enter OTP to complete authentication**

## Troubleshooting

### Common Issues

1. **"Access Denied" Error**
   - Ensure you're using an authorized email address
   - Check for typos in email address

2. **OTP Not Received**
   - Check backend console in development mode
   - Verify SMTP configuration in production
   - Check spam/junk folder

3. **"Session Expired" Error**
   - Sessions expire after 15 minutes
   - Restart the login process

4. **Rate Limited**
   - Wait for the specified cooldown period
   - Rate limits reset automatically

### Email Setup Issues

1. **Gmail Setup**:
   - Enable 2-Factor Authentication
   - Generate App Password (not regular password)
   - Use app password in SMTP_PASSWORD

2. **Connection Issues**:
   - Check firewall settings
   - Verify SMTP server and port
   - Test with email service provider's settings

## Monitoring

### Security Statistics

Access security stats (requires authentication):
```bash
GET /auth/security-stats
```

Returns:
- Active/expired session counts
- Rate limiting statistics
- System security status

### Cleanup Operations

Manually trigger cleanup (requires authentication):
```bash
POST /auth/cleanup
```

Cleans:
- Expired authentication sessions
- Expired OTP codes
- Old rate limiting data

## Architecture

### Database Schema

**auth_sessions**:
- `id` (TEXT, PRIMARY KEY) - Session identifier
- `username` (TEXT) - Associated username  
- `created_at` (TEXT) - Creation timestamp
- `expires_at` (TEXT) - Expiry timestamp
- `completed` (BOOLEAN) - Completion status

**otp_codes**:
- `session_id` (TEXT, PRIMARY KEY) - Links to auth_sessions
- `otp_code` (TEXT) - The 6-digit OTP code
- `email` (TEXT) - Email address for delivery
- `created_at` (TEXT) - Creation timestamp
- `expires_at` (TEXT) - OTP expiry timestamp
- `attempts` (INTEGER) - Validation attempts

### Frontend Components

- **LoginForm**: Enhanced with multi-step authentication
- **OtpVerificationForm**: Dedicated OTP input interface
- **AuthContext**: Updated with new authentication methods

### Backend Services

- **EmailWhitelistService**: Email authorization validation
- **OtpService**: OTP generation, storage, and validation
- **EmailService**: Professional email delivery
- **SessionService**: Temporary session management
- **RateLimiter**: Request rate limiting and monitoring

## Support

For issues or questions:
1. Check this documentation
2. Review console logs for error details
3. Test with integration test suite
4. Verify email configuration if using production mode
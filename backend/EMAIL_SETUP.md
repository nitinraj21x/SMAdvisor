# Email Service Configuration Guide

## Overview

The EmailService is configured to work in both development and production modes:

- **Development Mode**: OTP codes are logged to console (no email credentials required)
- **Production Mode**: OTP codes are sent via SMTP email service

## Environment Variables

Set these environment variables for production email sending:

```bash
# Required for production email sending
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Optional (defaults provided)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
FROM_EMAIL=noreply@msadvisor.com
FROM_NAME=MSAdvisor Security
```

## Gmail Setup (Recommended)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. **Set Environment Variables**:
   ```bash
   SMTP_USERNAME=your-email@gmail.com
   SMTP_PASSWORD=your-16-character-app-password
   ```

## Other Email Providers

### Outlook/Hotmail
```bash
SMTP_SERVER=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USERNAME=your-email@outlook.com
SMTP_PASSWORD=your-password
```

### Yahoo Mail
```bash
SMTP_SERVER=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_USERNAME=your-email@yahoo.com
SMTP_PASSWORD=your-app-password
```

## Testing Configuration

Run this command to test your email configuration:

```python
from auth import EmailService
result = EmailService.test_email_configuration()
print(result)
```

## Development Mode

When no SMTP credentials are provided:
- OTP codes are printed to console
- Authentication flow works normally
- Perfect for development and testing

## Security Features

The email service includes:
- ✅ Professional HTML email templates
- ✅ Security warnings and expiry notices
- ✅ Proper error handling
- ✅ Development/production mode detection
- ✅ SMTP authentication and encryption (TLS)

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check username/password
   - Use app passwords for Gmail
   - Enable "Less secure apps" if required

2. **Connection Timeout**
   - Check SMTP server and port
   - Verify firewall settings
   - Try different ports (25, 465, 587)

3. **Recipient Refused**
   - Verify email address format
   - Check for typos in recipient email

### Debug Mode

Set environment variable for detailed logging:
```bash
EMAIL_DEBUG=true
```
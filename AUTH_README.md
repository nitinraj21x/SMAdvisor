# MSAdvisor Authentication System

A robust JWT-based authentication system for the MSAdvisor financial analysis webapp.

## 🔐 Features

### Backend Authentication
- **JWT Token Authentication**: Secure token-based authentication with configurable expiration
- **Password Security**: Bcrypt hashing with salt for secure password storage
- **User Management**: Complete user registration, login, and profile management
- **Protected Endpoints**: All API endpoints require authentication
- **Database Integration**: SQLite database with user management tables

### Frontend Authentication
- **React Context**: Centralized authentication state management
- **Automatic Token Management**: Handles token storage and API header injection
- **Protected Routes**: Automatic redirection for unauthenticated users
- **Login/Register Forms**: Clean, responsive authentication UI
- **Session Persistence**: Maintains login state across browser sessions

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Run the setup script
python setup-auth.py

# Or manually:
cd backend && pip install -r requirements.txt
cd ../frontend && npm install
```

### 2. Environment Setup

Create `backend/.env`:
```env
SECRET_KEY=your-super-secret-key-here
DATABASE_URL=sqlite:///./msadvisor.db
```

### 3. Start the Application

```bash
# Terminal 1 - Backend
cd backend
uvicorn main:app --reload

# Terminal 2 - Frontend  
cd frontend
npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 📋 API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login user |
| GET | `/auth/me` | Get current user info |

### Protected Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/data/{ticker}` | Get stock data | ✅ |
| GET | `/api/strategy/{type}/{ticker}` | Get strategy signals | ✅ |
| GET | `/api/company/{ticker}` | Get company info | ✅ |

## 🔧 Authentication Flow

### Registration Flow
1. User fills registration form
2. Frontend validates input (password confirmation, etc.)
3. POST request to `/auth/register`
4. Backend validates uniqueness (username/email)
5. Password is hashed with bcrypt
6. User created in database
7. Automatic login after registration

### Login Flow
1. User enters credentials
2. POST request to `/auth/login`
3. Backend validates credentials
4. JWT token generated and returned
5. Token stored in localStorage
6. Token added to all future API requests

### API Request Flow
1. Frontend makes API request
2. Axios interceptor adds Authorization header
3. Backend validates JWT token
4. Request processed if token valid
5. 401 error if token invalid/expired

## 🛡️ Security Features

### Password Security
- **Bcrypt Hashing**: Industry-standard password hashing
- **Salt Generation**: Automatic salt generation for each password
- **Minimum Length**: 6 character minimum requirement

### Token Security
- **JWT Tokens**: Stateless, secure token format
- **Configurable Expiration**: Default 30 minutes (configurable)
- **Secure Secret**: Environment-based secret key
- **Automatic Cleanup**: Expired tokens automatically rejected

### Database Security
- **SQL Injection Protection**: Parameterized queries
- **Unique Constraints**: Username and email uniqueness enforced
- **Data Validation**: Pydantic models for input validation

## 🎨 Frontend Components

### AuthContext
Provides authentication state and methods throughout the app:
```jsx
const { user, login, register, logout, isAuthenticated } = useAuth()
```

### ProtectedRoute
Wraps components that require authentication:
```jsx
<ProtectedRoute>
  <YourComponent />
</ProtectedRoute>
```

### AuthPage
Combined login/register interface with form validation and error handling.

## 🔧 Configuration

### Backend Configuration

**Environment Variables** (backend/.env):
```env
SECRET_KEY=your-secret-key
ACCESS_TOKEN_EXPIRE_MINUTES=30
DATABASE_URL=sqlite:///./msadvisor.db
```

**Security Settings** (auth.py):
```python
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
```

### Frontend Configuration

**API Base URL** (lib/api.js):
```javascript
const API_BASE_URL = 'http://localhost:8000'
```

**Token Storage**: localStorage (configurable to cookies/sessionStorage)

## 🧪 Testing Authentication

### Manual Testing
1. Register a new user at http://localhost:5173
2. Verify login works with created credentials
3. Check that protected routes redirect when not logged in
4. Test logout functionality

### API Testing
```bash
# Register user
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"testpass123"}'

# Login
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}'

# Use token for protected endpoint
curl -X GET "http://localhost:8000/api/data/AAPL" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🚨 Troubleshooting

### Common Issues

**"Could not validate credentials"**
- Check if token is expired (default 30 minutes)
- Verify SECRET_KEY is consistent between requests
- Ensure Authorization header format: `Bearer <token>`

**"Username already registered"**
- Username must be unique across all users
- Try a different username or check existing users

**CORS Errors**
- Verify frontend URL in CORS middleware (main.py)
- Check if backend is running on correct port (8000)

**Database Errors**
- Ensure SQLite database is writable
- Check if database tables are created (run backend once)

### Debug Mode

Enable debug logging in backend:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## 🔄 Migration from Non-Auth Version

If upgrading from a version without authentication:

1. **Backup Data**: Export any important data from existing database
2. **Install Dependencies**: Run `pip install python-jose[cryptography] passlib[bcrypt]`
3. **Update Frontend**: Add authentication components and context
4. **Database Migration**: New user tables will be created automatically
5. **Environment Setup**: Add SECRET_KEY to environment variables

## 📚 Additional Resources

- [FastAPI Security Documentation](https://fastapi.tiangolo.com/tutorial/security/)
- [JWT.io](https://jwt.io/) - JWT token debugger
- [React Context Documentation](https://reactjs.org/docs/context.html)
- [Axios Interceptors](https://axios-http.com/docs/interceptors)

## 🤝 Contributing

When contributing to the authentication system:

1. **Security First**: Always prioritize security in any changes
2. **Test Thoroughly**: Test both happy path and error scenarios
3. **Documentation**: Update this README for any API changes
4. **Environment Variables**: Use environment variables for sensitive config
5. **Error Handling**: Provide clear, helpful error messages

---

**Security Note**: Always use HTTPS in production and keep your SECRET_KEY secure!
from fastapi import FastAPI, HTTPException, Depends, status, Request
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
import yfinance as yf
import pandas as pd
import numpy as np
from typing import Dict, List, Optional
from pydantic import BaseModel
import sqlite3
import json
from pathlib import Path
import time
from collections import defaultdict, deque

# Import authentication modules
from auth import (
    UserCreate, UserLogin, Token, User, 
    init_auth_db, authenticate_user, create_user, 
    create_access_token, get_current_active_user,
    get_user_by_username, get_user_by_email,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    # Enhanced authentication imports
    LoginStep1Request, LoginStep1Response, LoginStep2Request, OtpResendRequest,
    EmailWhitelistService, OtpService, EmailService, SessionService,
    ValidationUtils, AuthErrorHandler
)

app = FastAPI(title="MSAdvisor API", version="1.0.0")

# Rate limiting storage
rate_limit_storage = defaultdict(lambda: deque())

class RateLimiter:
    """Simple in-memory rate limiter"""
    
    @staticmethod
    def is_rate_limited(client_ip: str, endpoint: str, max_requests: int = 5, window_seconds: int = 300) -> bool:
        """Check if client is rate limited for specific endpoint"""
        key = f"{client_ip}:{endpoint}"
        now = time.time()
        
        # Clean old requests outside the window
        while rate_limit_storage[key] and rate_limit_storage[key][0] < now - window_seconds:
            rate_limit_storage[key].popleft()
        
        # Check if limit exceeded
        if len(rate_limit_storage[key]) >= max_requests:
            return True
        
        # Add current request
        rate_limit_storage[key].append(now)
        return False
    
    @staticmethod
    def get_rate_limit_info(client_ip: str, endpoint: str, max_requests: int = 5, window_seconds: int = 300) -> dict:
        """Get rate limit information for client"""
        key = f"{client_ip}:{endpoint}"
        now = time.time()
        
        # Clean old requests
        while rate_limit_storage[key] and rate_limit_storage[key][0] < now - window_seconds:
            rate_limit_storage[key].popleft()
        
        requests_made = len(rate_limit_storage[key])
        remaining = max(0, max_requests - requests_made)
        
        # Calculate reset time
        reset_time = int(now + window_seconds) if rate_limit_storage[key] else int(now)
        
        return {
            "requests_made": requests_made,
            "requests_remaining": remaining,
            "reset_time": reset_time,
            "window_seconds": window_seconds
        }

def get_client_ip(request: Request) -> str:
    """Get client IP address from request"""
    # Check for forwarded headers first (for reverse proxies)
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    
    # Fallback to direct connection IP
    return request.client.host if request.client else "unknown"

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite default port
        "http://localhost:5175",  # Alternative Vite port
        "http://localhost:3000",  # React dev server
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5175",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database setup
DB_PATH = "msadvisor.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # OHLCV data table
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
    
    # Company info table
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

init_db()
init_auth_db()

# Run database migration for enhanced authentication
try:
    from auth import migrate_auth_db
    migrate_auth_db()
    print("✓ Enhanced authentication database migration completed")
except Exception as e:
    print(f"Warning: Database migration failed: {e}")

# Clean up expired sessions on startup
try:
    SessionService.cleanup_expired_sessions()
    print("✓ Expired authentication sessions cleaned up")
except Exception as e:
    print(f"Warning: Session cleanup failed: {e}")

# Pydantic models
class StrategySignal(BaseModel):
    date: str
    signal: str  # "BUY", "SELL", "HOLD"
    price: float
    indicator_values: Dict

class StrategyResult(BaseModel):
    ticker: str
    strategy: str
    signals: List[StrategySignal]
    current_signal: str
    description: str
    formula: str

class CompanyInfo(BaseModel):
    ticker: str
    name: str
    sector: Optional[str] = None
    industry: Optional[str] = None
    market_cap: Optional[float] = None
    pe_ratio: Optional[float] = None
    pb_ratio: Optional[float] = None
    dividend_yield: Optional[float] = None
    week_52_high: Optional[float] = None
    week_52_low: Optional[float] = None

# Technical Indicators
class TechnicalIndicators:
    @staticmethod
    def rsi(prices, period=14):
        """Calculate RSI"""
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        rs = gain / loss
        return 100 - (100 / (1 + rs))
    
    @staticmethod
    def ema(prices, period):
        """Calculate EMA"""
        return prices.ewm(span=period).mean()
    
    @staticmethod
    def macd(prices, fast=12, slow=26, signal=9):
        """Calculate MACD"""
        ema_fast = TechnicalIndicators.ema(prices, fast)
        ema_slow = TechnicalIndicators.ema(prices, slow)
        macd_line = ema_fast - ema_slow
        signal_line = TechnicalIndicators.ema(macd_line, signal)
        return macd_line, signal_line
    
    @staticmethod
    def bollinger_bands(prices, period=20, std_dev=2):
        """Calculate Bollinger Bands"""
        sma = prices.rolling(window=period).mean()
        std = prices.rolling(window=period).std()
        upper_band = sma + (std * std_dev)
        lower_band = sma - (std * std_dev)
        return upper_band, lower_band, sma

# Strategy implementations
class StrategyEngine:
    @staticmethod
    def swing_trading(df: pd.DataFrame) -> List[StrategySignal]:
        """RSI < 30 and MACD bullish crossover = BUY, RSI > 70 or MACD bearish = SELL"""
        df['RSI'] = TechnicalIndicators.rsi(df['Close'])
        df['MACD'], df['MACD_Signal'] = TechnicalIndicators.macd(df['Close'])
        
        signals = []
        for i in range(26, len(df)):  # Start after MACD calculation period
            current = df.iloc[i]
            prev = df.iloc[i-1]
            
            # Skip if NaN values
            if pd.isna(current['RSI']) or pd.isna(current['MACD']) or pd.isna(current['MACD_Signal']):
                continue
            
            # MACD crossover
            macd_bullish = (current['MACD'] > current['MACD_Signal'] and 
                           prev['MACD'] <= prev['MACD_Signal'])
            macd_bearish = (current['MACD'] < current['MACD_Signal'] and 
                           prev['MACD'] >= prev['MACD_Signal'])
            
            signal = "HOLD"
            if current['RSI'] < 30 and macd_bullish:
                signal = "BUY"
            elif current['RSI'] > 70 or macd_bearish:
                signal = "SELL"
            
            signals.append(StrategySignal(
                date=str(current.name.date()),
                signal=signal,
                price=current['Close'],
                indicator_values={
                    "RSI": round(current['RSI'], 2),
                    "MACD": round(current['MACD'], 4),
                    "MACD_Signal": round(current['MACD_Signal'], 4)
                }
            ))
        
        return signals

    @staticmethod
    def trend_following(df: pd.DataFrame) -> List[StrategySignal]:
        """20-day EMA > 50-day EMA = BUY, 20-day EMA < 50-day EMA = SELL"""
        df['EMA_20'] = TechnicalIndicators.ema(df['Close'], 20)
        df['EMA_50'] = TechnicalIndicators.ema(df['Close'], 50)
        
        signals = []
        for i in range(50, len(df)):  # Start after 50 days for EMA_50
            current = df.iloc[i]
            
            # Skip if NaN values
            if pd.isna(current['EMA_20']) or pd.isna(current['EMA_50']):
                continue
            
            signal = "BUY" if current['EMA_20'] > current['EMA_50'] else "SELL"
            
            signals.append(StrategySignal(
                date=str(current.name.date()),
                signal=signal,
                price=current['Close'],
                indicator_values={
                    "EMA_20": round(current['EMA_20'], 2),
                    "EMA_50": round(current['EMA_50'], 2)
                }
            ))
        
        return signals

    @staticmethod
    def mean_reversion(df: pd.DataFrame) -> List[StrategySignal]:
        """Price < Lower BB = BUY, Price > Upper BB = SELL"""
        df['BB_Upper'], df['BB_Lower'], df['BB_Middle'] = TechnicalIndicators.bollinger_bands(df['Close'])
        
        signals = []
        for i in range(20, len(df)):
            current = df.iloc[i]
            
            # Skip if NaN values
            if pd.isna(current['BB_Upper']) or pd.isna(current['BB_Lower']):
                continue
            
            signal = "HOLD"
            if current['Close'] < current['BB_Lower']:
                signal = "BUY"
            elif current['Close'] > current['BB_Upper']:
                signal = "SELL"
            
            signals.append(StrategySignal(
                date=str(current.name.date()),
                signal=signal,
                price=current['Close'],
                indicator_values={
                    "BB_Upper": round(current['BB_Upper'], 2),
                    "BB_Lower": round(current['BB_Lower'], 2),
                    "BB_Middle": round(current['BB_Middle'], 2)
                }
            ))
        
        return signals

def get_cached_data(ticker: str, days: int = 365) -> Optional[pd.DataFrame]:
    """Get cached OHLCV data from database"""
    conn = sqlite3.connect(DB_PATH)
    
    # Check if we have recent data
    cutoff_date = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')
    query = """
        SELECT date, open, high, low, close, volume 
        FROM ohlcv 
        WHERE ticker = ? AND date >= ? 
        ORDER BY date
    """
    
    df = pd.read_sql_query(query, conn, params=(ticker, cutoff_date))
    conn.close()
    
    if len(df) > 0:
        df['date'] = pd.to_datetime(df['date'])
        df.set_index('date', inplace=True)
        df.columns = ['Open', 'High', 'Low', 'Close', 'Volume']
        return df
    
    return None

def cache_data(ticker: str, df: pd.DataFrame):
    """Cache OHLCV data to database"""
    conn = sqlite3.connect(DB_PATH)
    
    for date, row in df.iterrows():
        conn.execute("""
            INSERT OR REPLACE INTO ohlcv 
            (ticker, date, open, high, low, close, volume, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            ticker, 
            date.strftime('%Y-%m-%d'),
            row['Open'], row['High'], row['Low'], row['Close'], row['Volume'],
            datetime.now().isoformat()
        ))
    
    conn.commit()
    conn.close()

@app.get("/")
async def root():
    return {"message": "MSAdvisor API is running"}

# Authentication endpoints
@app.post("/auth/register", response_model=User)
async def register(user: UserCreate):
    """Register a new user"""
    # Validate email whitelist first
    email_validation = EmailWhitelistService.validate_email_access(user.email)
    if not email_validation["success"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=email_validation["error"]
        )
    
    # Check if username already exists
    if get_user_by_username(user.username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    # Check if email already exists
    if get_user_by_email(user.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    return create_user(user)

@app.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin):
    """Login user and return JWT token"""
    # Validate email whitelist
    email_validation = EmailWhitelistService.validate_email_access(user_credentials.username)
    if not email_validation["success"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=email_validation["error"]
        )
    
    # Find user by email address (since we're using email as username in the form)
    user = get_user_by_email(user_credentials.username)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Authenticate using the actual username and provided password
    authenticated_user = authenticate_user(user.username, user_credentials.password)
    if not authenticated_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": authenticated_user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/auth/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_active_user)):
    """Get current user information"""
    return current_user

# Enhanced authentication endpoints (COMMENTED OUT - OTP DISABLED)
"""
OTP AUTHENTICATION ENDPOINTS - TEMPORARILY DISABLED
The following endpoints are commented out to use single-stage authentication instead.
To re-enable OTP authentication, uncomment this entire section.

@app.post("/auth/login-step1", response_model=LoginStep1Response)
async def login_step1(credentials: LoginStep1Request, request: Request):
    \"\"\"Step 1: Validate credentials and send OTP\"\"\"
    try:
        # Rate limiting: 5 attempts per 5 minutes per IP
        client_ip = get_client_ip(request)
        if RateLimiter.is_rate_limited(client_ip, "login-step1", max_requests=5, window_seconds=300):
            rate_info = RateLimiter.get_rate_limit_info(client_ip, "login-step1", max_requests=5, window_seconds=300)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many login attempts. Try again in {rate_info['window_seconds']} seconds.",
                headers={"Retry-After": str(rate_info['window_seconds'])}
            )
        # Validate email whitelist
        email_validation = EmailWhitelistService.validate_email_access(credentials.username)
        if not email_validation["success"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=email_validation["error"]
            )
        
        # Find user by email address (since we're using email as username in the form)
        user = get_user_by_email(credentials.username)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Authenticate using the actual username and provided password
        authenticated_user = authenticate_user(user.username, credentials.password)
        if not authenticated_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Create authentication session
        session_id = SessionService.create_session(authenticated_user.username)
        if not session_id:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create authentication session"
            )
        
        # Generate and store OTP
        otp = OtpService.generate_otp()
        if not OtpService.store_otp(session_id, otp, authenticated_user.email):
            # Clean up session if OTP storage fails
            SessionService.clear_session(session_id)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to generate verification code"
            )
        
        # Send OTP email
        email_result = EmailService.send_otp_email(authenticated_user.email, otp)
        if not email_result["success"]:
            # Clean up session and OTP if email fails
            OtpService.clear_otp(session_id)
            SessionService.clear_session(session_id)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to send verification code: {email_result['error']}"
            )
        
        return LoginStep1Response(
            success=True,
            session_id=session_id,
            message=f"Verification code sent to {authenticated_user.email}"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred during authentication"
        )
"""

# Security monitoring endpoint (admin only)
@app.get("/auth/security-stats")
async def get_security_stats(current_user: User = Depends(get_current_active_user)):
    """Get security statistics (requires authentication)"""
    try:
        # Get session statistics
        session_stats = SessionService.get_session_stats()
        
        # Clean up expired sessions
        cleaned_sessions = SessionService.cleanup_expired_sessions()
        
        return {
            "timestamp": datetime.now().isoformat(),
            "session_stats": session_stats,
            "cleaned_expired_sessions": cleaned_sessions,
            "rate_limit_active_ips": len(rate_limit_storage),
            "security_status": "active"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve security statistics"
        )

# Cleanup task endpoint
@app.post("/auth/cleanup")
async def cleanup_auth_data(current_user: User = Depends(get_current_active_user)):
    """Clean up expired authentication data (requires authentication)"""
    try:
        # Clean up expired sessions and OTPs
        cleaned_sessions = SessionService.cleanup_expired_sessions()
        
        # Clean up old rate limit data (older than 1 hour)
        current_time = time.time()
        cleaned_rate_limits = 0
        
        for key in list(rate_limit_storage.keys()):
            # Remove entries older than 1 hour
            while rate_limit_storage[key] and rate_limit_storage[key][0] < current_time - 3600:
                rate_limit_storage[key].popleft()
            
            # Remove empty entries
            if not rate_limit_storage[key]:
                del rate_limit_storage[key]
                cleaned_rate_limits += 1
        
        return {
            "success": True,
            "cleaned_sessions": cleaned_sessions,
            "cleaned_rate_limit_entries": cleaned_rate_limits,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to clean up authentication data"
        )

@app.get("/api/data/{ticker}")
async def get_stock_data(ticker: str, period: str = "1y", current_user: User = Depends(get_current_active_user)):
    """Get OHLCV data for a ticker"""
    try:
        # Try cache first
        df = get_cached_data(ticker)
        
        if df is None or len(df) < 100:  # Fetch if no cache or insufficient data
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            
            if df.empty:
                raise HTTPException(status_code=404, detail=f"No data found for ticker {ticker}")
            
            # Cache the data
            cache_data(ticker, df)
        
        # Convert to JSON-serializable format
        data = []
        for date, row in df.iterrows():
            data.append({
                "date": date.strftime('%Y-%m-%d'),
                "open": round(row['Open'], 2),
                "high": round(row['High'], 2),
                "low": round(row['Low'], 2),
                "close": round(row['Close'], 2),
                "volume": int(row['Volume'])
            })
        
        return {"ticker": ticker, "data": data}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/strategy/{strategy_type}/{ticker}", response_model=StrategyResult)
async def get_strategy_signals(strategy_type: str, ticker: str, current_user: User = Depends(get_current_active_user)):
    """Get strategy signals for a ticker"""
    try:
        # Get stock data
        df = get_cached_data(ticker)
        if df is None:
            stock = yf.Ticker(ticker)
            df = stock.history(period="1y")
            if df.empty:
                raise HTTPException(status_code=404, detail=f"No data found for ticker {ticker}")
            cache_data(ticker, df)
        
        # Strategy descriptions and formulas
        strategy_info = {
            "swing_trading": {
                "description": "Medium-term trades (days–weeks), blending momentum + reversal.",
                "formula": "Buy: RSI < 30 and MACD bullish crossover. Sell: RSI > 70 or MACD bearish crossover."
            },
            "trend_following": {
                "description": "Capture long-lasting trends using moving averages.",
                "formula": "Buy: 20-day EMA > 50-day EMA. Sell: 20-day EMA < 50-day EMA."
            },
            "mean_reversion": {
                "description": "Price reverts back to average after extreme deviations.",
                "formula": "Buy: Price < Lower Bollinger Band (20, 2σ). Sell: Price > Upper Bollinger Band (20, 2σ)."
            }
        }
        
        if strategy_type not in strategy_info:
            raise HTTPException(status_code=400, detail=f"Strategy {strategy_type} not supported")
        
        # Get strategy signals
        engine = StrategyEngine()
        if strategy_type == "swing_trading":
            signals = engine.swing_trading(df.copy())
        elif strategy_type == "trend_following":
            signals = engine.trend_following(df.copy())
        elif strategy_type == "mean_reversion":
            signals = engine.mean_reversion(df.copy())
        
        current_signal = signals[-1].signal if signals else "HOLD"
        
        return StrategyResult(
            ticker=ticker,
            strategy=strategy_type,
            signals=signals[-30:],  # Last 30 signals
            current_signal=current_signal,
            description=strategy_info[strategy_type]["description"],
            formula=strategy_info[strategy_type]["formula"]
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/company/{ticker}", response_model=CompanyInfo)
async def get_company_info(ticker: str, current_user: User = Depends(get_current_active_user)):
    """Get company information and fundamentals"""
    try:
        stock = yf.Ticker(ticker)
        info = stock.info
        
        return CompanyInfo(
            ticker=ticker,
            name=info.get('longName', ticker),
            sector=info.get('sector'),
            industry=info.get('industry'),
            market_cap=info.get('marketCap'),
            pe_ratio=info.get('trailingPE'),
            pb_ratio=info.get('priceToBook'),
            dividend_yield=info.get('dividendYield'),
            week_52_high=info.get('fiftyTwoWeekHigh'),
            week_52_low=info.get('fiftyTwoWeekLow')
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/company/{ticker}/details")
async def get_company_details(ticker: str, current_user: User = Depends(get_current_active_user)):
    """Get detailed company information including financials"""
    try:
        stock = yf.Ticker(ticker)
        info = stock.info
        
        # Get financial statements
        try:
            financials = stock.financials
            balance_sheet = stock.balance_sheet
            cash_flow = stock.cashflow
        except:
            financials = pd.DataFrame()
            balance_sheet = pd.DataFrame()
            cash_flow = pd.DataFrame()
        
        # Basic company info
        basic_info = {
            "name": info.get('longName', ticker),
            "sector": info.get('sector', 'N/A'),
            "industry": info.get('industry', 'N/A'),
            "marketCap": info.get('marketCap', 0),
            "employees": info.get('fullTimeEmployees', 0),
            "website": info.get('website', ''),
            "description": info.get('longBusinessSummary', '')
        }
        
        # Financial ratios
        financial_ratios = {
            "pe": info.get('trailingPE', 0) or 0,
            "pb": info.get('priceToBook', 0) or 0,
            "roe": info.get('returnOnEquity', 0) or 0,
            "debt_to_equity": info.get('debtToEquity', 0) or 0,
            "current_ratio": info.get('currentRatio', 0) or 0,
            "quick_ratio": info.get('quickRatio', 0) or 0,
            "gross_margin": info.get('grossMargins', 0) or 0,
            "operating_margin": info.get('operatingMargins', 0) or 0,
            "net_margin": info.get('profitMargins', 0) or 0
        }
        
        # Simplified financial statements (last 4 quarters/years)
        balance_sheet_data = []
        income_statement_data = []
        cash_flow_data = []
        
        # Mock data for demonstration (replace with actual parsing)
        for i in range(4):
            period = f"Q{4-i} 2023" if i < 4 else f"2023"
            
            balance_sheet_data.append({
                "period": period,
                "totalAssets": info.get('totalAssets', 0) or 0,
                "totalLiabilities": info.get('totalDebt', 0) or 0,
                "totalEquity": info.get('totalStockholderEquity', 0) or 0,
                "cash": info.get('totalCash', 0) or 0,
                "debt": info.get('totalDebt', 0) or 0,
                "workingCapital": 0
            })
            
            income_statement_data.append({
                "period": period,
                "revenue": info.get('totalRevenue', 0) or 0,
                "grossProfit": info.get('grossProfits', 0) or 0,
                "operatingIncome": info.get('operatingIncome', 0) or 0,
                "netIncome": info.get('netIncomeToCommon', 0) or 0,
                "eps": info.get('trailingEps', 0) or 0,
                "ebitda": info.get('ebitda', 0) or 0
            })
            
            cash_flow_data.append({
                "period": period,
                "operatingCashFlow": info.get('operatingCashflow', 0) or 0,
                "investingCashFlow": 0,
                "financingCashFlow": 0,
                "freeCashFlow": info.get('freeCashflow', 0) or 0,
                "capex": 0
            })
        
        # Shareholding data (mock)
        shareholding_data = [
            {"category": "Institutional", "holder": "Vanguard Group", "percent": 7.5, "percentage": 7.5},
            {"category": "Institutional", "holder": "BlackRock", "percent": 6.2, "percentage": 6.2},
            {"category": "Mutual Fund", "holder": "Fidelity", "percent": 4.8, "percentage": 4.8},
            {"category": "Individual", "holder": "Retail Investors", "percent": 35.0, "percentage": 35.0},
            {"category": "Other", "holder": "Others", "percent": 46.5, "percentage": 46.5}
        ]
        
        return {
            "ticker": ticker,
            "data": {
                "basicInfo": basic_info,
                "financialRatios": financial_ratios,
                "balanceSheet": balance_sheet_data,
                "incomeStatement": income_statement_data,
                "cashFlow": cash_flow_data,
                "shareholding": shareholding_data
            },
            "lastUpdated": datetime.now().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/news/{ticker}")
async def get_company_news(ticker: str, limit: int = 10, current_user: User = Depends(get_current_active_user)):
    """Get news articles for a company"""
    try:
        stock = yf.Ticker(ticker)
        
        # Get news from yfinance
        try:
            news = stock.news
        except:
            news = []
        
        # Format news articles
        articles = []
        for article in news[:limit]:
            # Basic sentiment analysis (mock)
            title_lower = article.get('title', '').lower()
            sentiment = 'neutral'
            if any(word in title_lower for word in ['up', 'rise', 'gain', 'bull', 'positive', 'growth']):
                sentiment = 'positive'
            elif any(word in title_lower for word in ['down', 'fall', 'drop', 'bear', 'negative', 'loss']):
                sentiment = 'negative'
            
            articles.append({
                "title": article.get('title', 'No title'),
                "summary": article.get('summary', 'No summary available'),
                "publishedAt": datetime.fromtimestamp(article.get('providerPublishTime', 0)).isoformat() if article.get('providerPublishTime') else datetime.now().isoformat(),
                "source": article.get('publisher', 'Unknown'),
                "url": article.get('link', ''),
                "thumbnail": article.get('thumbnail', {}).get('resolutions', [{}])[0].get('url', '') if article.get('thumbnail') else '',
                "sentiment": sentiment
            })
        
        return {
            "ticker": ticker,
            "articles": articles,
            "lastUpdated": datetime.now().isoformat(),
            "totalArticles": len(articles)
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
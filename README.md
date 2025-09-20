# MSAdvisor

A modular React + FastAPI web application for financial strategies and market analysis.

## Features

### Strategies Tab
- **Active Strategies** (yfinance-supported):
  - Swing Trading (RSI + MACD)
  - Trend Following (EMA crossover)
  - Mean Reversion (Bollinger Bands)
  - Breakouts (20-day high/low)
  - Pairs Trading (Statistical Arbitrage)
  - Value Investing (P/E, P/B ratios)
  - Growth Investing (Revenue/EPS growth)

### Market Tab
- Company explorer with categories (NIFTY50, Fortune 500, Tech Giants)
- Search functionality
- Detailed stock information and charts

## Tech Stack

**Frontend:**
- React (Vite)
- Tailwind CSS + shadcn/ui
- Axios + React Query
- Recharts

**Backend:**
- FastAPI
- yfinance
- pandas + pandas-ta
- SQLite

## Getting Started

1. Install dependencies:
   ```bash
   # Backend
   cd backend && pip install -r requirements.txt
   
   # Frontend
   cd frontend && npm install
   ```

2. Run the application:
   ```bash
   # Backend (from backend directory)
   uvicorn main:app --reload
   
   # Frontend (from frontend directory)
   npm run dev
   ```

## Project Structure

```
msadvisor/
├── backend/           # FastAPI backend
│   ├── main.py       # Main API with strategy engines
│   ├── run.py        # Server runner
│   ├── requirements.txt
│   └── msadvisor.db  # SQLite database (created on first run)
├── frontend/          # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── docs/              # Documentation
├── setup.py           # Automated setup
├── start.bat/.sh      # Quick start scripts
└── README.md
```
#
# Data Storage & Retrieval

MSAdvisor implements a sophisticated caching system to minimize API calls and ensure optimal performance:

### Backend Data Management

**SQLite Database (`msadvisor.db`)**
- **OHLCV Table**: Stores historical price data (Open, High, Low, Close, Volume)
- **Companies Table**: Caches company fundamentals and metadata
- **Automatic Expiry**: Data older than 24 hours is refreshed automatically

**Caching Strategy**
- **Daily Refresh**: Stock data is cached for 24 hours to respect API limits
- **Smart Fetching**: Only fetches missing or expired data from yfinance
- **Request Deduplication**: Multiple requests for same ticker are consolidated

### Frontend Data Management

**React Query Integration**
- **5-minute Stale Time**: Data remains fresh for 5 minutes before refetch
- **10-minute Cache Time**: Data persists in memory for 10 minutes
- **Background Updates**: Automatic refetching when data becomes stale
- **Request Deduplication**: Prevents duplicate API calls across components

**API Endpoints**
- `GET /api/data/{ticker}` - OHLCV historical data
- `GET /api/strategy/{type}/{ticker}` - Strategy signals and analysis
- `GET /api/company/{ticker}` - Company fundamentals and info

### Performance Optimizations

1. **Database Indexing**: Primary keys on ticker+date for fast lookups
2. **Lazy Loading**: Data fetched only when needed
3. **Batch Processing**: Multiple indicators calculated in single pass
4. **Memory Management**: Efficient pandas operations with cleanup

### Data Flow Architecture

```
User Request → React Query Cache → API Call → SQLite Cache → yfinance API
     ↓              ↓                ↓            ↓             ↓
   Display ← Component Update ← JSON Response ← DB Query ← External Data
```

### Rate Limiting & Compliance

- **yfinance Limits**: Max 100 requests/day per ticker (cached to respect limits)
- **Error Handling**: Graceful fallbacks for API failures
- **Retry Logic**: Exponential backoff for failed requests
- **Data Validation**: Pydantic models ensure data integrity

See `docs/` folder for detailed technical documentation.
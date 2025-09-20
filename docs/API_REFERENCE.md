# API Reference Documentation

## Overview

MSAdvisor provides a RESTful API built with FastAPI for financial data retrieval and strategy analysis. All endpoints return JSON responses and include comprehensive error handling.

## Base URL

```
http://localhost:8000
```

## Authentication

Currently, no authentication is required. Future versions will implement API key authentication.

## Rate Limiting

- **yfinance API**: 100 requests/day per ticker (managed automatically)
- **Internal API**: No limits (cached responses)
- **Recommended**: Max 10 requests/second per client

## Endpoints

### Health Check

#### GET /
Check if the API is running.

**Response:**
```json
{
  "message": "MSAdvisor API is running"
}
```

### Stock Data

#### GET /api/data/{ticker}
Retrieve OHLCV (Open, High, Low, Close, Volume) data for a stock.

**Parameters:**
- `ticker` (path): Stock ticker symbol (e.g., "AAPL", "TSLA")
- `period` (query, optional): Time period (default: "1y")
  - Valid values: "1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "ytd", "max"

**Example Request:**
```bash
GET /api/data/AAPL?period=6mo
```

**Response:**
```json
{
  "ticker": "AAPL",
  "data": [
    {
      "date": "2024-01-02",
      "open": 187.15,
      "high": 188.44,
      "low": 183.89,
      "close": 185.64,
      "volume": 82488200
    },
    {
      "date": "2024-01-03",
      "open": 184.22,
      "high": 185.88,
      "low": 182.13,
      "close": 184.25,
      "volume": 58414200
    }
  ]
}
```

**Error Responses:**
- `404`: Ticker not found
- `500`: Internal server error

### Strategy Analysis

#### GET /api/strategy/{strategy_type}/{ticker}
Get trading signals and analysis for a specific strategy and ticker.

**Parameters:**
- `strategy_type` (path): Strategy identifier
  - Valid values: "swing_trading", "trend_following", "mean_reversion"
- `ticker` (path): Stock ticker symbol

**Example Request:**
```bash
GET /api/strategy/swing_trading/AAPL
```

**Response:**
```json
{
  "ticker": "AAPL",
  "strategy": "swing_trading",
  "current_signal": "BUY",
  "description": "Medium-term trades (days–weeks), blending momentum + reversal.",
  "formula": "Buy: RSI < 30 and MACD bullish crossover. Sell: RSI > 70 or MACD bearish crossover.",
  "signals": [
    {
      "date": "2024-01-15",
      "signal": "BUY",
      "price": 182.31,
      "indicator_values": {
        "RSI": 28.45,
        "MACD": 0.0234,
        "MACD_Signal": 0.0198
      }
    },
    {
      "date": "2024-01-16",
      "signal": "HOLD",
      "price": 184.92,
      "indicator_values": {
        "RSI": 32.18,
        "MACD": 0.0267,
        "MACD_Signal": 0.0221
      }
    }
  ]
}
```

**Strategy Types:**

1. **swing_trading**
   - **Description**: Medium-term trades (days–weeks), blending momentum + reversal
   - **Formula**: Buy: RSI < 30 and MACD bullish crossover. Sell: RSI > 70 or MACD bearish crossover
   - **Indicators**: RSI (14), MACD (12,26,9)

2. **trend_following**
   - **Description**: Capture long-lasting trends using moving averages
   - **Formula**: Buy: 20-day EMA > 50-day EMA. Sell: 20-day EMA < 50-day EMA
   - **Indicators**: EMA (20), EMA (50)

3. **mean_reversion**
   - **Description**: Price reverts back to average after extreme deviations
   - **Formula**: Buy: Price < Lower Bollinger Band (20, 2σ). Sell: Price > Upper Bollinger Band (20, 2σ)
   - **Indicators**: Bollinger Bands (20, 2)

**Error Responses:**
- `400`: Invalid strategy type
- `404`: Ticker not found
- `500`: Calculation error

### Company Information

#### GET /api/company/{ticker}
Retrieve company fundamentals and metadata.

**Parameters:**
- `ticker` (path): Stock ticker symbol

**Example Request:**
```bash
GET /api/company/AAPL
```

**Response:**
```json
{
  "ticker": "AAPL",
  "name": "Apple Inc.",
  "sector": "Technology",
  "industry": "Consumer Electronics",
  "market_cap": 2500000000000,
  "pe_ratio": 25.4,
  "pb_ratio": 8.2,
  "dividend_yield": 0.012,
  "week_52_high": 195.41,
  "week_52_low": 164.08
}
```

**Field Descriptions:**
- `market_cap`: Market capitalization in USD
- `pe_ratio`: Price-to-Earnings ratio
- `pb_ratio`: Price-to-Book ratio
- `dividend_yield`: Annual dividend yield (decimal format)
- `week_52_high/low`: 52-week high/low prices

**Error Responses:**
- `404`: Company not found
- `500`: Data retrieval error

## Data Models

### StrategySignal
```python
{
  "date": "string",           # ISO date format (YYYY-MM-DD)
  "signal": "string",         # "BUY", "SELL", or "HOLD"
  "price": "number",          # Stock price at signal time
  "indicator_values": {       # Technical indicator values
    "RSI": "number",
    "MACD": "number",
    "MACD_Signal": "number"
  }
}
```

### StrategyResult
```python
{
  "ticker": "string",         # Stock ticker symbol
  "strategy": "string",       # Strategy type identifier
  "signals": [StrategySignal], # Array of recent signals (last 30)
  "current_signal": "string", # Current trading signal
  "description": "string",    # Strategy description
  "formula": "string"         # Strategy formula/rules
}
```

### CompanyInfo
```python
{
  "ticker": "string",         # Stock ticker symbol
  "name": "string",           # Company full name
  "sector": "string",         # Business sector
  "industry": "string",       # Industry classification
  "market_cap": "number",     # Market capitalization
  "pe_ratio": "number",       # Price-to-Earnings ratio
  "pb_ratio": "number",       # Price-to-Book ratio
  "dividend_yield": "number", # Dividend yield (decimal)
  "week_52_high": "number",   # 52-week high price
  "week_52_low": "number"     # 52-week low price
}
```

## Error Handling

### Standard Error Response
```json
{
  "detail": "Error description"
}
```

### HTTP Status Codes
- `200`: Success
- `400`: Bad Request (invalid parameters)
- `404`: Not Found (ticker/resource not found)
- `422`: Validation Error (invalid data format)
- `500`: Internal Server Error
- `503`: Service Unavailable (external API down)

### Common Error Scenarios

1. **Invalid Ticker Symbol**
   ```json
   {
     "detail": "No data found for ticker INVALID"
   }
   ```

2. **Unsupported Strategy**
   ```json
   {
     "detail": "Strategy 'invalid_strategy' not supported"
   }
   ```

3. **API Rate Limit Exceeded**
   ```json
   {
     "detail": "Rate limit exceeded. Please try again later."
   }
   ```

## Caching Behavior

### Cache Headers
All responses include cache-related headers:
```
Cache-Control: public, max-age=300
ETag: "abc123"
Last-Modified: Wed, 15 Jan 2024 10:30:00 GMT
```

### Cache Strategy
- **OHLCV Data**: Cached for 24 hours
- **Strategy Signals**: Cached for 5 minutes
- **Company Info**: Cached for 1 week

### Cache Invalidation
- Manual refresh: Add `?refresh=true` parameter
- Automatic: Based on TTL settings
- Real-time: WebSocket updates (future feature)

## SDK Examples

### Python
```python
import requests

# Get stock data
response = requests.get("http://localhost:8000/api/data/AAPL")
data = response.json()

# Get strategy signals
response = requests.get("http://localhost:8000/api/strategy/swing_trading/AAPL")
signals = response.json()
```

### JavaScript
```javascript
// Using fetch API
const stockData = await fetch('/api/data/AAPL').then(r => r.json());
const signals = await fetch('/api/strategy/swing_trading/AAPL').then(r => r.json());

// Using axios
import axios from 'axios';
const { data: stockData } = await axios.get('/api/data/AAPL');
const { data: signals } = await axios.get('/api/strategy/swing_trading/AAPL');
```

### cURL
```bash
# Get stock data
curl -X GET "http://localhost:8000/api/data/AAPL?period=1y"

# Get strategy signals
curl -X GET "http://localhost:8000/api/strategy/swing_trading/AAPL"

# Get company info
curl -X GET "http://localhost:8000/api/company/AAPL"
```

## Interactive Documentation

FastAPI provides automatic interactive documentation:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Versioning

Current API version: `v1`

Future versions will be available at:
- `http://localhost:8000/v2/api/...`
- Backward compatibility maintained for 1 year

## Support

For API support and questions:
- GitHub Issues: [Repository Issues](https://github.com/your-repo/msadvisor/issues)
- Documentation: [Full Documentation](./README.md)
- Email: support@msadvisor.com (future)
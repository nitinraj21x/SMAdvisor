# Data Architecture Documentation

## Overview

MSAdvisor implements a multi-layered data architecture designed for performance, reliability, and scalability. The system minimizes external API calls while providing real-time financial data and analysis.

## Database Schema

### SQLite Database Structure

#### OHLCV Table
```sql
CREATE TABLE ohlcv (
    ticker TEXT,
    date TEXT,
    open REAL,
    high REAL,
    low REAL,
    close REAL,
    volume INTEGER,
    created_at TEXT,
    PRIMARY KEY (ticker, date)
);
```

**Purpose**: Stores historical price data for all tracked securities
**Indexing**: Composite primary key on (ticker, date) for O(log n) lookups
**Retention**: Data refreshed daily, older entries updated as needed

#### Companies Table
```sql
CREATE TABLE companies (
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
);
```

**Purpose**: Caches company fundamentals and metadata
**Indexing**: Primary key on ticker for O(1) lookups
**Update Frequency**: Weekly or on-demand

## Caching Strategy

### Three-Tier Caching System

1. **Browser Cache (React Query)**
   - **Stale Time**: 5 minutes
   - **Cache Time**: 10 minutes
   - **Background Refetch**: Enabled
   - **Deduplication**: Automatic

2. **Application Cache (SQLite)**
   - **TTL**: 24 hours for OHLCV data
   - **Storage**: Local SQLite database
   - **Persistence**: Survives server restarts

3. **External API (yfinance)**
   - **Rate Limits**: 100 requests/day per ticker
   - **Fallback**: Cached data when API unavailable
   - **Error Handling**: Exponential backoff

### Cache Hit Optimization

```python
def get_cached_data(ticker: str, days: int = 365) -> Optional[pd.DataFrame]:
    """
    Cache hit logic:
    1. Check if data exists in SQLite
    2. Verify data freshness (< 24 hours)
    3. Return cached data or None for cache miss
    """
    cutoff_date = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')
    # Query implementation...
```

## Data Flow Patterns

### Request Flow Diagram

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐    ┌──────────────┐
│   Frontend  │───▶│ React Query  │───▶│   FastAPI   │───▶│   SQLite     │
│ Component   │    │    Cache     │    │   Backend   │    │   Database   │
└─────────────┘    └──────────────┘    └─────────────┘    └──────────────┘
       ▲                   ▲                   │                   │
       │                   │                   ▼                   ▼
       │                   │            ┌─────────────┐    ┌──────────────┐
       │                   └────────────│  API Cache  │    │   yfinance   │
       │                                │   Miss      │───▶│     API      │
       └────────────────────────────────┴─────────────┘    └──────────────┘
```

### Strategy Calculation Pipeline

```
Raw OHLCV Data → Technical Indicators → Strategy Logic → Signal Generation
      │                    │                  │               │
   pandas DF         RSI, MACD, BB        Buy/Sell/Hold    JSON Response
```

## Performance Optimizations

### Database Optimizations

1. **Composite Indexing**
   ```sql
   PRIMARY KEY (ticker, date)  -- Enables range queries
   ```

2. **Prepared Statements**
   ```python
   cursor.execute("SELECT * FROM ohlcv WHERE ticker = ? AND date >= ?", params)
   ```

3. **Batch Inserts**
   ```python
   cursor.executemany("INSERT OR REPLACE INTO ohlcv VALUES (?, ?, ?, ?, ?, ?, ?, ?)", data)
   ```

### Memory Management

1. **DataFrame Cleanup**
   ```python
   df = df.copy()  # Avoid modifying original data
   del df  # Explicit cleanup after processing
   ```

2. **Lazy Loading**
   ```python
   # Only fetch data when actually needed
   @app.get("/api/strategy/{strategy_type}/{ticker}")
   async def get_strategy_signals(strategy_type: str, ticker: str):
   ```

3. **Chunked Processing**
   ```python
   # Process large datasets in chunks
   for chunk in pd.read_sql_query(query, conn, chunksize=1000):
       process_chunk(chunk)
   ```

## Error Handling & Resilience

### API Failure Scenarios

1. **yfinance API Down**
   - Fallback to cached data
   - Return stale data with warning
   - Retry with exponential backoff

2. **Database Corruption**
   - Automatic schema recreation
   - Data recovery from backups
   - Graceful degradation

3. **Network Timeouts**
   - 30-second timeout limit
   - Automatic retry (3 attempts)
   - Circuit breaker pattern

### Data Validation

```python
class StrategySignal(BaseModel):
    date: str
    signal: str  # "BUY", "SELL", "HOLD"
    price: float
    indicator_values: Dict
    
    @validator('signal')
    def validate_signal(cls, v):
        if v not in ['BUY', 'SELL', 'HOLD']:
            raise ValueError('Invalid signal type')
        return v
```

## Monitoring & Metrics

### Key Performance Indicators

- **Cache Hit Rate**: Target >90%
- **API Response Time**: <500ms average
- **Database Query Time**: <50ms average
- **Memory Usage**: <512MB peak

### Logging Strategy

```python
import logging

logger = logging.getLogger(__name__)

# Cache hits/misses
logger.info(f"Cache HIT for {ticker}")
logger.warning(f"Cache MISS for {ticker}, fetching from API")

# Performance metrics
logger.info(f"Strategy calculation took {elapsed_time:.2f}s")
```

## Scalability Considerations

### Horizontal Scaling

1. **Database Sharding**
   - Partition by ticker symbol
   - Separate read/write replicas

2. **API Load Balancing**
   - Multiple FastAPI instances
   - Shared SQLite database

3. **Cache Distribution**
   - Redis for shared caching
   - Consistent hashing

### Vertical Scaling

1. **Database Optimization**
   - Connection pooling
   - Query optimization
   - Index tuning

2. **Memory Scaling**
   - Increased cache sizes
   - Better garbage collection
   - Memory-mapped files

## Security Considerations

### Data Protection

1. **Input Validation**
   - Ticker symbol sanitization
   - SQL injection prevention
   - Parameter validation

2. **Rate Limiting**
   - Per-IP request limits
   - API key rotation
   - DDoS protection

3. **Data Encryption**
   - SQLite encryption (optional)
   - HTTPS for all API calls
   - Secure headers

## Backup & Recovery

### Backup Strategy

1. **Daily Snapshots**
   ```bash
   sqlite3 msadvisor.db ".backup backup_$(date +%Y%m%d).db"
   ```

2. **Incremental Backups**
   - WAL file preservation
   - Point-in-time recovery

3. **Cloud Backup**
   - Automated uploads
   - Cross-region replication

### Recovery Procedures

1. **Database Corruption**
   ```bash
   sqlite3 msadvisor.db ".recover" | sqlite3 recovered.db
   ```

2. **Data Loss**
   - Restore from latest backup
   - Re-fetch critical data
   - Validate data integrity

## Future Enhancements

### Planned Improvements

1. **Redis Integration**
   - Distributed caching
   - Session management
   - Real-time updates

2. **Time-Series Database**
   - InfluxDB for OHLCV data
   - Better compression
   - Advanced analytics

3. **Event Streaming**
   - Apache Kafka
   - Real-time data pipeline
   - Event sourcing

### Migration Path

1. **Phase 1**: Redis cache layer
2. **Phase 2**: Time-series database
3. **Phase 3**: Event-driven architecture
4. **Phase 4**: Microservices decomposition
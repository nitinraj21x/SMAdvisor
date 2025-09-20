# MSAdvisor Documentation

Welcome to the MSAdvisor documentation. This directory contains comprehensive guides for understanding, deploying, and maintaining the MSAdvisor financial analysis platform.

## Documentation Structure

### 📊 [Data Architecture](./DATA_ARCHITECTURE.md)
Comprehensive guide to MSAdvisor's data storage and retrieval system:
- **Database Schema**: SQLite table structures and indexing strategies
- **Caching Strategy**: Three-tier caching system (Browser → SQLite → yfinance)
- **Performance Optimizations**: Query optimization, memory management, and batch processing
- **Data Flow Patterns**: Request flow diagrams and processing pipelines
- **Error Handling**: Resilience patterns and data validation
- **Scalability**: Horizontal and vertical scaling considerations

### 🔌 [API Reference](./API_REFERENCE.md)
Complete API documentation for developers:
- **Endpoints**: All available REST endpoints with examples
- **Data Models**: Request/response schemas and validation rules
- **Authentication**: Current and planned security measures
- **Rate Limiting**: API limits and caching behavior
- **Error Handling**: Standard error responses and troubleshooting
- **SDK Examples**: Code samples in Python, JavaScript, and cURL

### 🚀 [Deployment Guide](./DEPLOYMENT.md)
Production deployment instructions and best practices:
- **Local Development**: Quick start and manual setup
- **Docker Deployment**: Containerization with docker-compose
- **Cloud Platforms**: AWS, GCP, and Heroku deployment guides
- **VPS Setup**: systemd services and Nginx configuration
- **SSL/TLS**: Certificate management and security
- **Monitoring**: Prometheus, Grafana, and ELK stack integration
- **Backup & Recovery**: Automated backup strategies

## Quick Reference

### Key Features
- **Real-time Strategy Analysis**: 3 active trading strategies with technical indicators
- **Market Explorer**: Categorized company browser with search functionality
- **Intelligent Caching**: Multi-layer caching to minimize API calls
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Modular Architecture**: Easy to extend with new strategies and data sources

### Technology Stack
- **Backend**: FastAPI, SQLite, yfinance, pandas
- **Frontend**: React, Vite, Tailwind CSS, React Query, Recharts
- **Deployment**: Docker, Nginx, systemd
- **Monitoring**: Prometheus, Grafana, ELK

### Data Sources
- **Primary**: yfinance (Yahoo Finance API)
- **Caching**: SQLite database with 24-hour TTL
- **Rate Limits**: 100 requests/day per ticker (automatically managed)

## Getting Started

1. **Installation**
   ```bash
   git clone <repository-url>
   cd msadvisor
   python setup.py
   ```

2. **Development**
   ```bash
   # Backend
   cd backend && python run.py
   
   # Frontend
   cd frontend && npm run dev
   ```

3. **Access**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React App     │───▶│   FastAPI       │───▶│   SQLite DB     │
│   (Frontend)    │    │   (Backend)     │    │   (Cache)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  React Query    │    │  Strategy       │    │   yfinance      │
│  (Cache)        │    │  Engine         │    │   (External)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Strategy Implementation

### Active Strategies
1. **Swing Trading**: RSI + MACD crossover signals
2. **Trend Following**: EMA crossover strategy
3. **Mean Reversion**: Bollinger Bands strategy

### Technical Indicators
- **RSI**: Relative Strength Index (14-period)
- **MACD**: Moving Average Convergence Divergence (12,26,9)
- **EMA**: Exponential Moving Average (20,50)
- **Bollinger Bands**: 20-period with 2σ standard deviation

## Data Flow

### Request Processing
1. **User Request** → Frontend component
2. **React Query Check** → Return cached data if fresh
3. **API Call** → FastAPI backend endpoint
4. **Database Check** → Return cached data if < 24 hours old
5. **External API** → Fetch from yfinance if cache miss
6. **Data Processing** → Calculate indicators and signals
7. **Response** → JSON data with caching headers

### Caching Strategy
- **Frontend**: 5-minute stale time, 10-minute cache time
- **Backend**: 24-hour SQLite cache for OHLCV data
- **External**: Rate-limited yfinance API calls

## Performance Metrics

### Target Performance
- **API Response Time**: < 500ms average
- **Cache Hit Rate**: > 90%
- **Database Query Time**: < 50ms
- **Memory Usage**: < 512MB peak

### Monitoring
- **Health Checks**: `/health` endpoint
- **Metrics**: Prometheus integration
- **Logging**: Structured JSON logs
- **Alerts**: Grafana dashboards

## Security

### Current Implementation
- **CORS**: Configured for localhost development
- **Input Validation**: Pydantic models for all endpoints
- **SQL Injection**: Parameterized queries only
- **Rate Limiting**: Built-in yfinance API management

### Production Recommendations
- **HTTPS**: SSL/TLS certificates (Let's Encrypt)
- **API Keys**: Authentication for production use
- **Rate Limiting**: Per-IP request limits
- **Monitoring**: Security event logging

## Contributing

### Development Workflow
1. Fork the repository
2. Create feature branch
3. Implement changes with tests
4. Update documentation
5. Submit pull request

### Code Standards
- **Python**: PEP 8, type hints, docstrings
- **JavaScript**: ESLint, Prettier formatting
- **Git**: Conventional commit messages
- **Testing**: Unit tests for all new features

## Support

### Documentation
- **Main README**: [../README.md](../README.md)
- **API Docs**: http://localhost:8000/docs (when running)
- **GitHub Issues**: Report bugs and feature requests

### Community
- **Discussions**: GitHub Discussions for questions
- **Wiki**: Community-maintained guides and tips
- **Releases**: Regular updates with changelog

## Roadmap

### Version 1.1 (Next Release)
- [ ] Additional technical indicators (Stochastic, Williams %R)
- [ ] More trading strategies (Breakouts, Pairs Trading)
- [ ] Real-time data updates via WebSocket
- [ ] User authentication and portfolios

### Version 2.0 (Future)
- [ ] Machine learning strategy recommendations
- [ ] Multi-asset support (crypto, forex, commodities)
- [ ] Advanced backtesting engine
- [ ] Social trading features

### Long-term Vision
- [ ] Mobile applications (React Native)
- [ ] Institutional features (API keys, higher limits)
- [ ] Third-party integrations (brokers, news feeds)
- [ ] Advanced analytics and reporting

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainers**: MSAdvisor Development Team
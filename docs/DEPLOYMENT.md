# Deployment Guide

## Overview

This guide covers deployment options for MSAdvisor, from local development to production environments.

## Local Development

### Prerequisites
- Python 3.8+
- Node.js 16+
- Git

### Quick Start
```bash
git clone <repository-url>
cd msadvisor
python setup.py
```

### Manual Setup
```bash
# Backend
cd backend
pip install -r requirements.txt
python run.py

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Production Deployment

### Docker Deployment

#### Dockerfile (Backend)
```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .
EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### Dockerfile (Frontend)
```dockerfile
FROM node:18-alpine as build

WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci --only=production

COPY frontend/ .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### docker-compose.yml
```yaml
version: '3.8'

services:
  backend:
    build: 
      context: .
      dockerfile: backend/Dockerfile
    ports:
      - "8000:8000"
    volumes:
      - ./data:/app/data
    environment:
      - DATABASE_URL=sqlite:///data/msadvisor.db
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: frontend/Dockerfile
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped

volumes:
  redis_data:
```

### Cloud Deployment

#### AWS Deployment

**Using AWS ECS**
```bash
# Build and push images
docker build -t msadvisor-backend ./backend
docker build -t msadvisor-frontend ./frontend

# Tag for ECR
docker tag msadvisor-backend:latest 123456789.dkr.ecr.us-east-1.amazonaws.com/msadvisor-backend:latest
docker tag msadvisor-frontend:latest 123456789.dkr.ecr.us-east-1.amazonaws.com/msadvisor-frontend:latest

# Push to ECR
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/msadvisor-backend:latest
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/msadvisor-frontend:latest
```

**ECS Task Definition**
```json
{
  "family": "msadvisor",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/msadvisor-backend:latest",
      "portMappings": [
        {
          "containerPort": 8000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "DATABASE_URL",
          "value": "sqlite:///data/msadvisor.db"
        }
      ]
    }
  ]
}
```

#### Google Cloud Platform

**Using Cloud Run**
```bash
# Build and deploy backend
gcloud builds submit --tag gcr.io/PROJECT_ID/msadvisor-backend ./backend
gcloud run deploy msadvisor-backend --image gcr.io/PROJECT_ID/msadvisor-backend --platform managed

# Build and deploy frontend
gcloud builds submit --tag gcr.io/PROJECT_ID/msadvisor-frontend ./frontend
gcloud run deploy msadvisor-frontend --image gcr.io/PROJECT_ID/msadvisor-frontend --platform managed
```

#### Heroku Deployment

**Backend (Procfile)**
```
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

**Frontend (package.json)**
```json
{
  "scripts": {
    "build": "vite build",
    "start": "vite preview --port $PORT"
  }
}
```

**Deploy Commands**
```bash
# Backend
heroku create msadvisor-backend
git subtree push --prefix backend heroku main

# Frontend
heroku create msadvisor-frontend
heroku buildpacks:set heroku/nodejs
git subtree push --prefix frontend heroku main
```

### VPS Deployment

#### Using systemd (Ubuntu/CentOS)

**Backend Service (/etc/systemd/system/msadvisor-backend.service)**
```ini
[Unit]
Description=MSAdvisor Backend
After=network.target

[Service]
Type=simple
User=msadvisor
WorkingDirectory=/opt/msadvisor/backend
Environment=PATH=/opt/msadvisor/venv/bin
ExecStart=/opt/msadvisor/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

**Frontend Service (using PM2)**
```bash
# Install PM2
npm install -g pm2

# Start frontend
cd frontend
npm run build
pm2 serve dist 3000 --name msadvisor-frontend

# Save PM2 configuration
pm2 save
pm2 startup
```

**Nginx Configuration**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Database Configuration

### SQLite (Development)
```python
DATABASE_URL = "sqlite:///./msadvisor.db"
```

### PostgreSQL (Production)
```python
DATABASE_URL = "postgresql://user:password@localhost/msadvisor"
```

**Migration Script**
```python
import sqlite3
import psycopg2
import pandas as pd

# Export from SQLite
sqlite_conn = sqlite3.connect('msadvisor.db')
df = pd.read_sql_query("SELECT * FROM ohlcv", sqlite_conn)

# Import to PostgreSQL
pg_conn = psycopg2.connect(DATABASE_URL)
df.to_sql('ohlcv', pg_conn, if_exists='replace', index=False)
```

## Environment Variables

### Backend (.env)
```bash
# Database
DATABASE_URL=sqlite:///./msadvisor.db
REDIS_URL=redis://localhost:6379

# API Keys
ALPHA_VANTAGE_API_KEY=your_key_here
FINNHUB_API_KEY=your_key_here

# Security
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com

# Logging
LOG_LEVEL=INFO
LOG_FILE=/var/log/msadvisor/backend.log
```

### Frontend (.env)
```bash
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_NAME=MSAdvisor
VITE_APP_VERSION=1.0.0
```

## SSL/TLS Configuration

### Let's Encrypt (Certbot)
```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
0 12 * * * /usr/bin/certbot renew --quiet
```

### Nginx SSL Configuration
```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;

    # Your existing location blocks...
}
```

## Monitoring & Logging

### Application Monitoring

**Prometheus Configuration**
```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'msadvisor-backend'
    static_configs:
      - targets: ['localhost:8000']
    metrics_path: /metrics
```

**Grafana Dashboard**
```json
{
  "dashboard": {
    "title": "MSAdvisor Metrics",
    "panels": [
      {
        "title": "API Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "http_request_duration_seconds_bucket"
          }
        ]
      }
    ]
  }
}
```

### Log Aggregation

**ELK Stack Configuration**
```yaml
# docker-compose.yml
version: '3.8'
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:7.14.0
    environment:
      - discovery.type=single-node
    ports:
      - "9200:9200"

  logstash:
    image: docker.elastic.co/logstash/logstash:7.14.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf

  kibana:
    image: docker.elastic.co/kibana/kibana:7.14.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch
```

## Backup & Recovery

### Automated Backup Script
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/backups/msadvisor"
DB_FILE="/opt/msadvisor/backend/msadvisor.db"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
sqlite3 $DB_FILE ".backup $BACKUP_DIR/msadvisor_$DATE.db"

# Compress backup
gzip $BACKUP_DIR/msadvisor_$DATE.db

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/msadvisor_$DATE.db.gz s3://your-backup-bucket/

# Clean old backups (keep last 30 days)
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete
```

### Cron Job
```bash
# Add to crontab
0 2 * * * /opt/scripts/backup.sh
```

## Performance Optimization

### Backend Optimization
```python
# Use connection pooling
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

engine = create_engine(
    DATABASE_URL,
    poolclass=StaticPool,
    pool_size=20,
    max_overflow=30
)
```

### Frontend Optimization
```javascript
// Code splitting
const StrategiesTab = lazy(() => import('./components/StrategiesTab'));
const MarketTab = lazy(() => import('./components/MarketTab'));

// Service worker for caching
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
```

### CDN Configuration
```nginx
# Static assets caching
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## Security Considerations

### API Security
```python
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

app.add_middleware(
    TrustedHostMiddleware, 
    allowed_hosts=["your-domain.com", "*.your-domain.com"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

### Rate Limiting
```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.get("/api/data/{ticker}")
@limiter.limit("10/minute")
async def get_stock_data(request: Request, ticker: str):
    # Implementation...
```

## Troubleshooting

### Common Issues

1. **Database Lock Error**
   ```bash
   # Check for zombie processes
   ps aux | grep python
   kill -9 <pid>
   
   # Reset database
   rm msadvisor.db
   python -c "from main import init_db; init_db()"
   ```

2. **Memory Issues**
   ```bash
   # Monitor memory usage
   htop
   
   # Increase swap space
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   ```

3. **API Rate Limits**
   ```python
   # Implement exponential backoff
   import time
   import random
   
   def retry_with_backoff(func, max_retries=3):
       for i in range(max_retries):
           try:
               return func()
           except Exception as e:
               if i == max_retries - 1:
                   raise e
               time.sleep(2 ** i + random.uniform(0, 1))
   ```

### Health Checks

**Backend Health Check**
```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0"
    }
```

**Frontend Health Check**
```javascript
// Check API connectivity
const healthCheck = async () => {
  try {
    const response = await fetch('/api/health');
    return response.ok;
  } catch (error) {
    return false;
  }
};
```

## Maintenance

### Regular Maintenance Tasks

1. **Database Optimization**
   ```sql
   VACUUM;
   REINDEX;
   ANALYZE;
   ```

2. **Log Rotation**
   ```bash
   # /etc/logrotate.d/msadvisor
   /var/log/msadvisor/*.log {
       daily
       rotate 30
       compress
       delaycompress
       missingok
       notifempty
   }
   ```

3. **Dependency Updates**
   ```bash
   # Backend
   pip list --outdated
   pip install --upgrade package_name
   
   # Frontend
   npm outdated
   npm update
   ```

### Monitoring Checklist

- [ ] API response times < 500ms
- [ ] Database query times < 50ms
- [ ] Memory usage < 80%
- [ ] Disk space > 20% free
- [ ] SSL certificate valid
- [ ] Backup completion
- [ ] Log file sizes
- [ ] Error rates < 1%
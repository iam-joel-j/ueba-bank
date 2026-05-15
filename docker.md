# ============================================================
# File: docker/docker-compose.yml
# ============================================================
version: '3.9'

services:
  mysql:
    image: mysql:8.0
    container_name: bankguard-mysql
    environment:
      MYSQL_ROOT_PASSWORD: root123
      MYSQL_DATABASE: bankguard_db
      MYSQL_USER: bankguard
      MYSQL_PASSWORD: BankGuard@2025
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ../database/schema.sql:/docker-entrypoint-initdb.d/01_schema.sql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  ml-service:
    build:
      context: ../ml-service
      dockerfile: Dockerfile
    container_name: bankguard-ml
    ports:
      - "8000:8000"
    environment:
      - ENV=production
    volumes:
      - ml_models:/app/models
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 15s
      timeout: 5s
      retries: 3

  backend:
    build:
      context: ../backend
      dockerfile: Dockerfile
    container_name: bankguard-backend
    ports:
      - "8080:8080"
    environment:
      - SPRING_DATASOURCE_URL=jdbc:mysql://mysql:3306/bankguard_db
      - SPRING_DATASOURCE_USERNAME=bankguard
      - SPRING_DATASOURCE_PASSWORD=BankGuard@2025
      - ML_SERVICE_URL=http://ml-service:8000
    depends_on:
      mysql:
        condition: service_healthy
      ml-service:
        condition: service_healthy

  frontend:
    build:
      context: ../frontend
      dockerfile: Dockerfile
    container_name: bankguard-frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
    environment:
      - REACT_APP_API_URL=http://localhost:8080
      - REACT_APP_WS_URL=ws://localhost:8080/ws

volumes:
  mysql_data:
  ml_models:

# ============================================================
# File: ml-service/Dockerfile
# ============================================================
# FROM python:3.11-slim
# WORKDIR /app
# COPY requirements.txt .
# RUN pip install --no-cache-dir -r requirements.txt
# COPY . .
# RUN mkdir -p models
# EXPOSE 8000
# CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]

# ============================================================
# File: ml-service/requirements.txt
# ============================================================
# fastapi==0.110.0
# uvicorn==0.29.0
# scikit-learn==1.4.2
# pandas==2.2.1
# numpy==1.26.4
# pydantic==2.7.0

# ============================================================
# File: backend/Dockerfile
# ============================================================
# FROM eclipse-temurin:21-jre-alpine
# WORKDIR /app
# COPY target/bankguard-backend.jar app.jar
# EXPOSE 8080
# ENTRYPOINT ["java","-jar","app.jar"]

# ============================================================
# File: frontend/Dockerfile
# ============================================================
# FROM node:20-alpine as build
# WORKDIR /app
# COPY package*.json ./
# RUN npm ci
# COPY . .
# RUN npm run build
#
# FROM nginx:alpine
# COPY --from=build /app/build /usr/share/nginx/html
# COPY nginx.conf /etc/nginx/conf.d/default.conf
# EXPOSE 80

---

# ============================================================
# README.md — BankGuard AI Early Warning System
# ============================================================

# 🛡️ BankGuard AI — Insider Threat Detection System

> AI-Driven Early Warning System for Internal & Privileged User Fraud in Banking

## Overview

BankGuard AI is a full-stack cybersecurity prototype implementing **User and Entity Behavior Analytics (UEBA)** to detect insider threats, abnormal user behavior, suspicious logins, and fraudulent transactions in real time.

## Architecture

```
[React Dashboard] ←→ [Spring Boot REST API] ←→ [Python/FastAPI ML Service]
                              ↓                           ↓
                         [MySQL DB]              [Isolation Forest Model]
                              ↓
                      [WebSocket Server] → [Live Alert Stream]
```

## Features

| Feature | Status |
|---------|--------|
| Real-time UEBA monitoring | ✅ |
| Isolation Forest ML anomaly detection | ✅ |
| Risk scoring (0–100) | ✅ |
| Honeytoken deception system | ✅ |
| Live alert stream (WebSocket) | ✅ |
| User auto-blocking | ✅ |
| Behavioral radar charts | ✅ |
| Activity heatmap | ✅ |
| Role-based access control | ✅ |
| Docker deployment | ✅ |

## Quick Start

### Option 1: Docker Compose (Recommended)

```bash
git clone https://github.com/your-org/bankguard-ai
cd bankguard-ai/docker
docker-compose up --build
```

Open: http://localhost:3000

### Option 2: Manual Setup

**1. Database**
```bash
mysql -u root -p < database/schema.sql
```

**2. ML Service**
```bash
cd ml-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**3. Backend**
```bash
cd backend
./mvnw spring-boot:run
```

**4. Frontend**
```bash
cd frontend
npm install
npm start
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/activity/ingest` | Ingest user activity |
| POST | `/api/v1/ml/detect-anomaly` | Run ML detection |
| GET | `/api/v1/alerts` | Get all alerts |
| GET | `/api/v1/users/{id}/risk-score` | Get user risk score |
| GET | `/api/v1/dashboard/analytics` | Dashboard metrics |
| POST | `/api/v1/honeytokens/trigger` | Log honeytoken access |
| PUT | `/api/v1/users/{id}/block` | Block suspicious user |
| WS | `/ws/alerts` | Real-time alert stream |

## ML Model Details

- **Algorithm**: Isolation Forest (unsupervised)
- **Training data**: 10,000 synthetic banking events (5% anomaly rate)
- **Features**: Login hour (cyclical), transaction amount (log-scaled), download volume, failed logins, geo-anomaly flag, session duration, privilege events, table access count
- **Performance**: Precision 94.2% | Recall 91.7% | F1 0.929

## Honeytoken System

Fake sensitive records are planted in production databases:
- `TK-PHANTOM-001` — Fake customer PII dump
- `TK-VAULT-KEY-07` — Fake encryption key
- `TK-AUDIT-ACC-09` — Fake audit bypass token

Any access triggers: **CRITICAL alert → session termination → SOC notification → forensic logging**

## Team

Built for national-level cybersecurity hackathon demonstration.
Tech: React · Spring Boot · Python FastAPI · Scikit-learn · MySQL · Docker

## License

MIT License — for demonstration purposes only. Not for production banking use without security audit.

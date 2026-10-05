# GD Arena

**GD Arena** is an AI-powered Group Discussion and Debate Assessment platform designed to evaluate speech, debate arguments, communication fluency, and participant dynamics using modern full-stack web technologies and machine learning pipelines.

---

## Architecture & Monorepo Structure

GD Arena is organized as a modular 3-tier monorepo:

```text
gd-arena.com/
├── apps/
│   ├── frontend/         # Client SPA (React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui)
│   ├── backend/          # Core REST API (Node.js + Express + Prisma 7 + MySQL + JWT Auth)
│   └── ml/               # Machine Learning API (Python 3.11 + FastAPI + WhisperX + Evaluation Pipeline)
├── docker/               # Docker configurations & persistent data volumes
├── docs/                 # Architectural documentation & developer guides
│   ├── backend/          # Backend architecture, conventions, and endpoints
│   ├── frontend/         # Frontend component architecture, theme tokens, and routing
│   ├── ml/               # ML strategy pattern, API routes, and dependency management
│   ├── database.md       # Prisma 7 setup, schema reference, and migration guide
│   └── README.md         # Central documentation index
└── docker-compose.yml    # Infrastructure backing services (MySQL, Redis, MinIO, phpMyAdmin)
```

---

## Applications & Tech Stack

| Service | Path | Tech Stack | Port | Documentation |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | [`apps/frontend`](apps/frontend/) | React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, React Router v7 | `3000` | [Frontend Docs](docs/frontend/README.md) |
| **Backend** | [`apps/backend`](apps/backend/) | Node.js (ESM), Express 4, Prisma 7, MariaDB/MySQL, Zod, Jose | `3001` | [Backend Docs](docs/backend/README.md) |
| **ML Service** | [`apps/ml`](apps/ml/) | Python 3.11, FastAPI, WhisperX, PyTorch, Scikit-learn, LanguageTool | `8000` | [ML Docs](docs/ml/README.md) |

---

## Infrastructure Services (Docker)

Backing services run via Docker Compose for zero-friction local setup:

| Service | Container Name | Ports | Description |
| :--- | :--- | :--- | :--- |
| **MySQL** | `gd-arena-mysql` | `3306:3306` | Relational database (MySQL 8.4) |
| **Redis** | `gd-arena-redis` | `6380:6379` | In-memory cache & task queue storage |
| **MinIO** | `gd-arena-minio` | `9000:9000`, `9001:9001` | S3-compatible audio chunk & object storage |
| **phpMyAdmin** | `gd-arena-phpmyadmin` | `8080:80` | Web database management interface |

---

## Quick Start Guide

### 1. Prerequisites
- **Docker** & **Docker Compose**
- **Node.js**: `>= 20.12.0`
- **Python**: `3.11`

### 2. Start Infrastructure
Start the Docker backing services from the project root:
```bash
docker compose up -d
```

### 3. Start Backend API
```bash
cd apps/backend
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run dev
```
Backend API will be running at [http://localhost:3001](http://localhost:3001).

### 4. Start Frontend Application
```bash
cd apps/frontend
cp .env.example .env
npm install
npm run dev
```
Frontend web app will be running at [http://localhost:3000](http://localhost:3000).

### 5. Start Machine Learning Service
```bash
cd apps/ml
cp .env.example .env
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements/development.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
ML API will be running at [http://localhost:8000](http://localhost:8000) (Swagger docs at [http://localhost:8000/docs](http://localhost:8000/docs)).

---

## Detailed Documentation

For thorough guides, schemas, and troubleshooting, explore the `docs/` folder:
- 📖 **[Central Documentation Index](docs/README.md)**
- 🎨 **[Frontend Documentation](docs/frontend/README.md)**
- ⚙️ **[Backend Documentation](docs/backend/README.md)**
- 🤖 **[ML Service Documentation](docs/ml/README.md)**
  - [API Endpoints](docs/ml/api.md)
  - [AI Services & Strategy Pattern](docs/ml/ai_services.md)
  - [Dependency Management](docs/ml/dependencies.md)
- 🗄️ **[Database Setup & Migration Guide](docs/database.md)**

# GD Arena Documentation

Welcome to the documentation for the GD Arena monorepo. This directory contains all architectural and technical documentation for the various applications and services in the project.

---

## Architecture & Project Structure

The monorepo follows the explicit architectural tier standard:

```text
apps/
├── frontend/     # Client SPA (React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui)
├── backend/      # Core REST API (Node.js + Express + Prisma 7 + MySQL + JWT)
└── ml/           # Machine Learning service (Python + FastAPI + WhisperX + Evaluation Pipeline)
```

- **[Frontend Application](frontend/README.md)**: Vite + React 19 SPA, Tailwind CSS v4, shadcn/ui design system, React Router.
- **[Backend Service](backend/README.md)**: Express REST API, Prisma ORM, JWT authentication, cookie management, error handling.
- **[Machine Learning Service (ML)](ml/README.md)**: AI transcription service, speech evaluation pipeline, strategy pattern, and API routes.
- **[Database Architecture](database.md)**: Database schema overview, Prisma migrations, and connection details.

---

## Setup & Development Workflow

The project uses a hybrid development setup: infrastructure services (Databases, Cache, Storage) run in Docker, while the core applications (Frontend, Backend, ML) run locally on your host machine for faster development and hot reload.

### 1. Start Infrastructure Services
Requires **Docker**. Start the backing services from the root of the project:
```bash
docker compose up -d
```
This spins up:
- **MySQL**: Port `3306` (Database)
- **Redis**: Port `6380` (Cache / Task queue)
- **MinIO**: Ports `9000` & `9001` (S3-compatible Object Storage & Web Console)
- **phpMyAdmin**: Port `8080` (Web Database UI)

### 2. Start the Backend API
Requires **Node.js >= 20.12.0**.
```bash
cd apps/backend
cp .env.example .env
npm install
# Generate the Prisma client
npm run db:generate
# Apply database migrations
npm run db:migrate
# Start development server
npm run dev
```
*(Runs on [http://localhost:3001](http://localhost:3001))*

### 3. Start the Frontend Application
Requires **Node.js >= 20.12.0**.
```bash
cd apps/frontend
cp .env.example .env
npm install
npm run dev
```
*(Runs on [http://localhost:3000](http://localhost:3000))*

### 4. Start the Machine Learning Service
Requires **Python 3.11**.
```bash
cd apps/ml
cp .env.example .env
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements/development.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*(Runs on [http://localhost:8000](http://localhost:8000), Swagger docs at [http://localhost:8000/docs](http://localhost:8000/docs))*

# comment by diksha
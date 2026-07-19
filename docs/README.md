# GD Arena Documentation

Welcome to the documentation for the GD Arena monorepo. This directory contains all the architectural and technical documentation for the various applications and services in the project.

## Project Structure

- **[Machine Learning Service (ML)](ml/README.md)**: Documentation for the AI transcription service, including the strategy pattern, API routes, and heavy/light dependency management.
- **[Web Application (Frontend)](web/README.md)**: Documentation for the Next.js frontend application.

## Setup & Development Workflow

The project uses a hybrid development setup: infrastructure services (Databases, Cache, Storage) run in Docker, while the core applications (Web, ML) run locally on your host machine for faster development and debugging.

### 1. Start Infrastructure Services
Requires **Docker**. Start the backing services from the root of the project:
```bash
docker compose up -d
```
This spins up:
- MySQL (Port 3306)
- Redis (Port 6380)
- MinIO (Ports 9000 & 9001)
- phpMyAdmin (Port 8080)

### 2. Start the Machine Learning Service
Requires **Python 3.11**.
```bash
cd apps/ml
python3.11 -m venv venv
source venv/bin/activate
# Install local development requirements
pip install -r requirements/development.txt
# Start the API
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*(See [ML Documentation](ml/README.md) for more details on production vs development environments).*

### 3. Start the Web Application
Requires **Node.js 24**.
```bash
cd apps/web
npm install
# Note: Since Prisma is used, you may need to generate the client:
npx prisma generate
# Start the Next.js frontend
npm run dev
```

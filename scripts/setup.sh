#!/bin/bash

echo "🚀 Starting GD Arena Setup for Mac/Linux..."

# Navigate to project root (assuming script is run from project root or scripts folder)
# We ensure we are in the project root
cd "$(dirname "$0")/.." || exit

# 1. Setup .env files
echo "📄 Setting up environment files..."
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo "   - Created backend/.env"
fi

if [ ! -f frontend/.env ]; then
    touch frontend/.env
    echo "   - Created frontend/.env"
fi

# 2. Start containers
echo "🐳 Starting Docker containers..."
docker compose up -d --build

# 3. Wait for containers and dependencies to initialize
# Note: npm install and composer install are handled automatically 
# by the container startup commands in docker-compose.yml
echo "⏳ Waiting 15 seconds for containers to initialize and dependencies to install..."
sleep 15

# 4. Laravel Setup
echo "🔑 Generating Laravel App Key..."
docker compose exec backend php artisan key:generate

echo "🗄️ Running Database Migrations..."
docker compose exec backend php artisan migrate --force

echo "✅ Setup complete! Your app is running at:"
echo "🌐 Frontend: http://localhost:5173"
echo "🌐 Backend: http://localhost:8000"
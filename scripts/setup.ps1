Write-Host "🚀 Starting GD Arena Setup for Windows..." -ForegroundColor Cyan

# Navigate to project root (assuming script is run from project root or scripts folder)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location -Path "$ScriptDir\.."

# 1. Setup .env files
Write-Host "📄 Setting up environment files..." -ForegroundColor Yellow
if (-Not (Test-Path "backend\.env")) {
    Copy-Item "backend\.env.example" -Destination "backend\.env"
    Write-Host "   - Created backend\.env" -ForegroundColor Green
}

if (-Not (Test-Path "frontend\.env")) {
    New-Item -Path "frontend\.env" -ItemType File | Out-Null
    Write-Host "   - Created frontend\.env" -ForegroundColor Green
}

# 2. Start containers
Write-Host "🐳 Starting Docker containers..." -ForegroundColor Yellow
docker compose up -d --build

# 3. Wait for containers and dependencies to initialize
# Note: npm install and composer install are handled automatically 
# by the container startup commands in docker-compose.yml
Write-Host "⏳ Waiting 15 seconds for containers to initialize and dependencies to install..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# 4. Laravel Setup
Write-Host "🔑 Generating Laravel App Key..." -ForegroundColor Yellow
docker compose exec backend php artisan key:generate

Write-Host "🗄️ Running Database Migrations..." -ForegroundColor Yellow
docker compose exec backend php artisan migrate --force

Write-Host "✅ Setup complete! Your app is running at:" -ForegroundColor Green
Write-Host "🌐 Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "🌐 Backend: http://localhost:8000" -ForegroundColor Cyan
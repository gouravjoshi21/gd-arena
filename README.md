# GD Arena

This is a monolithic repository containing a React frontend, a Laravel backend, and a MySQL database, all managed via Docker.

## Prerequisites

Make sure you have the following installed on your system:
- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)

## Getting Started

Follow these steps to get the project up and running:

1. **Clone the repository** (if you haven't already) and navigate to the project root directory.

2. **Start the containers**
   Run the following command to build and start all the services in the background:
   ```bash
   docker compose up -d --build
   ```

   *Note: On the first run, Docker will download the necessary images and install frontend and backend dependencies (via `npm install` and `composer install`), which might take a few minutes.*

## Services & URLs

Once the containers are up and running, you can access the following services:

- **Frontend (React)**: [http://localhost:5173](http://localhost:5173)
- **Backend (Laravel API)**: [http://localhost:8000](http://localhost:8000)
- **phpMyAdmin (Database UI)**: [http://localhost:8080](http://localhost:8080)

### Database Credentials

If you need to connect to the database manually or via a GUI tool, use the following credentials:
- **Host**: `127.0.0.1` (or `mysql` from within another Docker container)
- **Port**: `3306`
- **Database**: `gd_arena`
- **Username**: `gd_arena`
- **Password**: `root`

## Useful Commands

Here are some helpful Docker Compose commands you can use in the root directory:

- **View Logs**: To see the output from all containers, run:
  ```bash
  docker compose logs -f
  ```
  *(Press `Ctrl+C` to stop viewing logs)*

- **Stop the application**: To stop all running containers without destroying them:
  ```bash
  docker compose stop
  ```

- **Tear down the application**: To stop and remove the containers and networks:
  ```bash
  docker compose down
  ```

- **Run Artisan commands**: To run Laravel artisan commands on the backend container:
  ```bash
  docker exec -it gd-arena-backend php artisan <command>
  ```
  *Example: `docker exec -it gd-arena-backend php artisan migrate`*

- **Run NPM commands**: To run npm commands on the frontend container:
  ```bash
  docker exec -it gd-arena-frontend npm run <script>
  ```

## Make Commands (Automation)

To make it even easier to start and manage this project, a `Makefile` has been provided to automate the entire setup process. 

Instead of running commands individually, you or any other developer can simply run:
```bash
make setup
```

This will automatically:
1. Create `.env` files if they don't exist
2. Boot up the Docker containers
3. Wait for `npm install` and `composer install` to finish
4. Generate the Laravel application key
5. Run your database migrations

Other available `make` commands:
- `make up`: Start the containers
- `make down`: Stop and tear down containers
- `make restart`: Restart all containers
- `make logs`: View logs for all containers
- `make migrate`: Run database migrations
- `make key-generate`: Generate Laravel app key

## Setup Scripts (Alternative to Make)

If you don't have `make` installed, you can use the provided setup scripts in the `scripts` directory to automate the startup process:

**Mac/Linux**:
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

**Windows (PowerShell)**:
```powershell
.\scripts\setup.ps1
```

## Manual Setup (Local Development)

If you prefer to set up the frontend and backend on your own local environment instead of using Docker, you can run their respective commands manually:

### Backend (Laravel)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install PHP dependencies:
   ```bash
   composer install
   ```
3. Copy the environment file (ensure you update your database credentials to point to your local MySQL server instead of Docker):
   ```bash
   cp .env.example .env
   ```
4. Generate the application key:
   ```bash
   php artisan key:generate
   ```
5. Run database migrations:
   ```bash
   php artisan migrate
   ```
6. Start the local server:
   ```bash
   php artisan serve
   ```

### Frontend (React)
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

# GD Arena - Backend API (`apps/backend`)

The core REST API service for GD Arena, built with Node.js, Express, Prisma 7, and MySQL/MariaDB.

For the complete architectural guide, request envelopes, and endpoint specifications, see the **[Backend Documentation](../../docs/backend/README.md)**.

---

## Tech Stack

- **Runtime:** Node.js `>= 20.12.0` (ES Modules)
- **Framework:** [Express 4](https://expressjs.com/)
- **ORM:** [Prisma 7](https://www.prisma.io/) with `@prisma/adapter-mariadb`
- **Database:** MySQL 8.4 / MariaDB
- **Authentication:** JWT (via [jose](https://github.com/panva/jose)), HTTP-only secure refresh cookies, bcryptjs
- **Validation:** [Zod 4](https://zod.dev/)
- **Security:** [Helmet](https://helmetjs.github.io/), CORS origin whitelisting

---

## Getting Started

### 1. Prerequisites
- **Node.js**: `>= 20.12.0`
- **Docker**: For running the MySQL and Redis containers (`docker compose up -d` at repo root)

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure `DATABASE_URL` matches your running MySQL instance (default: `mysql://nextuser:password@localhost:3306/next_app`).

### 4. Database Setup
```bash
# Generate the Prisma client
npm run db:generate

# Run schema migrations
npm run db:migrate
```

### 5. Run Development Server
```bash
npm run dev
```
The server runs on [http://localhost:3001](http://localhost:3001) using Node.js native `--watch` mode.

---

## NPM Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts server with native Node.js file watching (`node --watch src/index.js`) |
| `npm run start` | Starts server in production mode (`node src/index.js`) |
| `npm run db:generate` | Generates the Prisma Client |
| `npm run db:migrate` | Runs database migrations in development (`prisma migrate dev`) |
| `npm run db:push` | Pushes schema state directly to the database without creating migrations |
| `npm run db:studio` | Opens Prisma Studio GUI in the browser |

---

## Directory Overview

```text
src/
├── app.js               # Express application setup (middleware, routes, error handlers)
├── index.js             # Server entrypoint & graceful shutdown
├── config/              # Validated environment configuration (env.js)
├── controllers/         # HTTP controllers (auth, health)
├── lib/                 # Infrastructure singletons (prisma client, jwt, password, cookie)
├── middlewares/         # Auth guard & error handling middleware
├── routes/              # Route definitions (/api/auth, /api/health)
├── schemas/             # Zod validation schemas
├── services/            # Business logic & database operations (auth, email)
└── utils/               # Structured responses (ApiResponse) & errors (ApiError)
```

For full details on endpoints, error handling, and response formats, refer to:
- [Backend Documentation](../../docs/backend/README.md)
- [Database Architecture & Migration Guide](../../docs/database.md)

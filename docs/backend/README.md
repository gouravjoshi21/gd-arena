# Backend Service (`apps/backend`)

The GD Arena Backend is a Node.js REST API built with Express, Prisma 7, and MariaDB/MySQL. It powers authentication, user sessions, discussion rooms, and business logic for the GD Arena platform.

---

## Architecture & Directory Layout

The service adheres to Clean Layered Architecture with standardized naming conventions (kebab-case utilities, singular route modules, infrastructure client singletons in `lib/`):

```text
apps/backend/
├── .env.example              # Environment variables template
├── package.json              # ES Modules ("type": "module"), Node.js >= 20.12
├── prisma.config.js          # Prisma 7 configuration file
├── prisma/
│   └── schema.prisma         # Single source of truth for the database schema
└── src/
    ├── app.js                # Express app factory (helmet, cors, routes, error handlers)
    ├── index.js              # Application entrypoint (boot verification & graceful shutdown)
    ├── config/
    │   └── env.js            # Type-safe environment validation via Zod
    ├── controllers/          # HTTP request handlers & response orchestration
    │   ├── auth.controller.js
    │   └── health.controller.js
    ├── lib/                  # Infrastructure clients, singletons & adapters
    │   ├── cookie.js         # Refresh token cookie options & helpers
    │   ├── index.js          # Barrel export for lib utilities
    │   ├── jwt.js            # JWT signing & verification (jose library)
    │   ├── password.js       # Bcrypt hashing & password comparison
    │   ├── prisma.js         # PrismaClient singleton with PrismaMariaDb driver adapter
    │   └── token.js          # Cryptographic opaque tokens (SHA-256)
    ├── middlewares/          # Express middleware functions
    │   ├── auth.middleware.js # Bearer token authentication guard
    │   └── error.middleware.js# 404 handler, Zod, ApiError & Prisma error formatting
    ├── routes/               # API route definitions
    │   ├── auth.route.js     # /api/auth routes
    │   ├── health.route.js   # /api/health route
    │   └── index.js          # Root API router (/api mount)
    ├── schemas/              # Zod validation schemas for requests
    │   └── auth.schema.js    # Register, login, refresh, password reset schemas
    ├── services/             # Business domain logic & database transactions
    │   ├── auth.service.js   # User registration, token rotation, password recovery
    │   └── email.service.js  # Transactional emails via Nodemailer
    └── utils/                # Pure stateless helpers & response formatters
        ├── api-error.js      # Structured ApiError class (badRequest, unauthorized, etc.)
        ├── api-response.js   # Standardized JSON response envelope (success, created, error)
        ├── async-handler.js  # Async route handler error forwarding wrapper
        └── index.js          # Barrel export for utilities
```

---

## Standardized Conventions

1. **Infrastructure Singletons in `lib/`**:
   The `prisma.js` database client singleton is located in `src/lib/` alongside auth/token adapters, keeping `src/utils/` reserved for pure, stateless functions.

2. **Kebab-Case Utility & Response Naming**:
   - `api-error.js` (`ApiError`)
   - `api-response.js` (`ApiResponse`)
   - `async-handler.js` (`asyncHandler`)

3. **Singular Route Suffix**:
   Route files match their controller counterparts (`auth.route.js` $\leftrightarrow$ `auth.controller.js`).

4. **Named and Default Exports**:
   Utilities export both named and default exports for maximum compatibility across modern ES Modules.

---

## API Response Format

All responses follow a predictable JSON envelope:

### Success (`ApiResponse.success` / `ApiResponse.created`)
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "User Name"
    },
    "accessToken": "eyJhbGciOi..."
  }
}
```

### Error (`errorHandler` / `ApiError`)
```json
{
  "success": false,
  "message": "Invalid request data",
  "errors": {
    "email": ["Please enter a valid email address."]
  }
}
```

---

## API Endpoints

### Health Check
| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health status and server timestamp | Public |

### Authentication (`/api/auth`)
| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user account | Public |
| `POST` | `/api/auth/login` | Login with email and password | Public |
| `POST` | `/api/auth/refresh` | Refresh access token (cookie/body) | Public |
| `POST` | `/api/auth/logout` | Revoke refresh token and clear cookie | Public |
| `POST` | `/api/auth/forgot-password` | Request password reset email | Public |
| `POST` | `/api/auth/reset-password` | Reset password using one-time token | Public |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Bearer Token |

### LiveKit WebRTC (`/api/livekit`)
| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/api/livekit/token` | Generates LiveKit room access token | Public |
| `GET` | `/api/livekit/status` | LiveKit cloud configuration readiness check | Public |

### Discussion Rooms (`/api/rooms`)
| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/rooms` | Create new discussion room | Bearer Token |
| `GET` | `/api/rooms` | List public and user discussion rooms | Optional Bearer |
| `GET` | `/api/rooms/:code` | Get room details by code | Optional Bearer |
| `POST` | `/api/rooms/:code/join` | Join discussion room as participant | Bearer Token |
| `POST` | `/api/rooms/:code/start` | Start live discussion session | Bearer Token (Host) |
| `POST` | `/api/rooms/:code/end` | End live discussion session & trigger ML evaluation | Bearer Token (Host/Admin) |
| `GET` | `/api/rooms/:code/results` | View evaluated results & standings. **Access Control:** Requires user to be room host, registered participant, or platform `ADMIN` (403 Forbidden otherwise). | Bearer Token |

### Admin Moderation & Management (`/api/admin`)
| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/overview` | Platform metrics (users, rooms, pending, active, completed) and real 90-day `activityTrends` (discussions & participants volume) | Bearer Token (Admin) |
| `GET` | `/api/admin/rooms` | List and filter all rooms with approval status | Bearer Token (Admin) |
| `POST` | `/api/admin/rooms/:code/approval` | Approve or reject room creation request | Bearer Token (Admin) |
| `GET` | `/api/admin/rooms/active` | Live monitor active discussions | Bearer Token (Admin) |
| `GET` | `/api/admin/rooms/completed` | List completed discussions with evaluation status | Bearer Token (Admin) |
| `GET` | `/api/admin/users` | List platform users with counts | Bearer Token (Admin) |
| `GET` | `/api/admin/users/:id` | Detailed user profile, hosted rooms, and **joined discussion rooms** | Bearer Token (Admin) |
| `PATCH` | `/api/admin/users/:id/role` | Promote/demote user to `ADMIN` or `USER` | Bearer Token (Admin) |

---

## Environment Variables

Configure `.env` in `apps/backend/`:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `3001` |
| `NODE_ENV` | Environment mode (`development`, `production`, `test`) | `development` |
| `DATABASE_URL` | MySQL/MariaDB connection string | Required |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:3000,http://localhost:5173` |
| `APP_URL` | Frontend URL for reset password links | `http://localhost:3000` |
| `JWT_SECRET_KEY` | Secret key for signing JWT access tokens (>=16 chars) | Required |
| `ACCESS_TOKEN_EXPIRY` | Short-lived JWT expiration | `15m` |
| `REFRESH_TOKEN_EXPIRY_DAYS` | Hashed refresh token validity | `7` |
| `SMTP_HOST` | Outgoing SMTP host (optional, logs to console if unset) | `""` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | `""` |
| `SMTP_PASS` | SMTP password | `""` |
| `SMTP_FROM` | From email address | `no-reply@localhost` |

---

## Development & Database Commands

```bash
# Install dependencies
npm install

# Generate Prisma Client
npm run db:generate

# Run database migrations
npm run db:migrate

# Push schema changes directly (prototyping)
npm run db:push

# Open Prisma Studio web GUI
npm run db:studio

# Start in development mode (hot reloading via Node.js native watch)
npm run dev

# Start production server
npm run start
```

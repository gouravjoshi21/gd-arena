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

---

## API Reference

All endpoints are prefixed with `/api`. All request bodies are JSON (`Content-Type: application/json`). All responses follow the envelope:

```json
{ "success": true, "message": "...", "data": { ... } }
{ "success": false, "message": "...", "errors": { ... } }
```

---

### Authentication — `/api/auth`

---

#### `POST /api/auth/register`

Creates a new user account and issues tokens.

**Request body**
| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `email` | string | ✅ | Must be a valid email |
| `password` | string | ✅ | 6–72 characters |
| `name` | string | ❌ | Defaults to email username if omitted |

**Response `201`**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": { "id": 1, "name": "Alice", "email": "alice@example.com", "role": null, "createdAt": "...", "updatedAt": "..." },
    "accessToken": "<jwt>"
  }
}
```

**Sets cookie** `refresh_token` (httpOnly, path `/api/auth`)

**Errors**
| Status | Message |
| :--- | :--- |
| 400 | An account with this email already exists. |
| 400 | Invalid request data (validation errors in `errors`) |

---

#### `POST /api/auth/login`

Authenticates an existing user.

**Request body**
| Field | Type | Required |
| :--- | :--- | :--- |
| `email` | string | ✅ |
| `password` | string | ✅ |

**Response `200`**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "name": "Alice", "email": "alice@example.com", ... },
    "accessToken": "<jwt>"
  }
}
```

**Sets cookie** `refresh_token`

**Errors**
| Status | Message |
| :--- | :--- |
| 400 | Invalid email or password. |

---

#### `POST /api/auth/refresh`

Issues a new access token and rotates the refresh token.

**Request body** *(optional — cookie is preferred)*
| Field | Type | Required |
| :--- | :--- | :--- |
| `refreshToken` | string | ❌ | Falls back to `refresh_token` cookie |

**Response `200`**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "email": "alice@example.com" },
    "accessToken": "<new-jwt>"
  }
}
```

**Sets cookie** `refresh_token` (rotated)

**Errors**
| Status | Message |
| :--- | :--- |
| 401 | Missing refresh token. |
| 401 | Invalid or expired refresh token. |

---

#### `POST /api/auth/logout`

Revokes the refresh token and clears the cookie.

**Request body** *(optional — cookie is preferred)*
| Field | Type | Required |
| :--- | :--- | :--- |
| `refreshToken` | string | ❌ |

**Response `200`**
```json
{ "success": true, "message": "Logged out." }
```

**Clears cookie** `refresh_token`

---

#### `POST /api/auth/forgot-password`

Sends a password reset link to the given email.

**Request body**
| Field | Type | Required |
| :--- | :--- | :--- |
| `email` | string | ✅ |

**Response `200`**
```json
{
  "success": true,
  "message": "If an account exists for that email, a reset link has been sent."
}
```

> Always returns the same response regardless of whether the email exists (prevents enumeration).

---

#### `POST /api/auth/reset-password`

Resets the user's password using a one-time token. Invalidates all active sessions.

**Request body**
| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `token` | string | ✅ | Raw token from the reset link |
| `password` | string | ✅ | 6–72 characters |

**Response `200`**
```json
{ "success": true, "message": "Password reset successfully." }
```

**Errors**
| Status | Message |
| :--- | :--- |
| 400 | Invalid or expired reset token. |

---

#### `GET /api/auth/me`

Returns the authenticated user's profile. Requires a valid access token.

**Headers**
```
Authorization: Bearer <accessToken>
```

**Response `200`**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "email": "alice@example.com" }
  }
}
```

**Errors**
| Status | Message |
| :--- | :--- |
| 401 | Missing or invalid authorization header. |
| 401 | Invalid or expired access token. |

---

### Rooms — `/api/rooms`

All room endpoints require authentication (`Authorization: Bearer <accessToken>`).

---

#### `POST /api/rooms`

Creates a new room. The authenticated user becomes the host and is automatically added as an `ACTIVE` `HOST` participant.

**Request body**
| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `name` | string | ✅ | Max 255 characters |
| `topic` | string | ✅ | Max 500 characters |
| `duration` | integer | ✅ | Minutes, 1–480 |
| `description` | string | ❌ | Max 1000 characters |

**Response `201`**
```json
{
  "success": true,
  "message": "Room created successfully.",
  "data": {
    "room": {
      "id": 1,
      "code": "A3KX9B2M",
      "name": "GD Practice",
      "topic": "Climate change solutions",
      "description": null,
      "duration": 30,
      "status": "WAITING",
      "startedAt": null,
      "endedAt": null,
      "createdAt": "...",
      "updatedAt": "...",
      "host": { "id": 1, "name": "Alice", "email": "alice@example.com", ... }
    }
  }
}
```

**Errors**
| Status | Message |
| :--- | :--- |
| 400 | Invalid request data (validation errors in `errors`) |

---

#### `POST /api/rooms/join`

Joins an existing room by its code. The user is added as a `PENDING` participant awaiting host approval. Works for both `WAITING` and `ACTIVE` rooms.

If the user was previously `REJECTED` or `LEFT`, their existing participant record is reset to `PENDING` rather than creating a new one.

**Request body**
| Field | Type | Required |
| :--- | :--- | :--- |
| `code` | string | ✅ |

**Response `200`**
```json
{
  "success": true,
  "message": "Joined room successfully. Waiting for host approval.",
  "data": {
    "room": { "id": 1, "code": "A3KX9B2M", "name": "GD Practice", "status": "WAITING", "host": { ... } },
    "participant": { "id": 5, "role": "PARTICIPANT", "status": "PENDING", "user": { ... } }
  }
}
```

**Errors**
| Status | Message |
| :--- | :--- |
| 404 | Room not found. |
| 400 | This GD has already completed. |
| 400 | This room has been canceled. |
| 400 | You are the host of this room. |
| 400 | You have already joined this room. |

---

#### `GET /api/rooms/:code/participants/waiting`

Returns the list of `PENDING` participants for a room, ordered by join time (oldest first). Accessible to any participant of the room (host or approved members).

**URL params**
| Param | Description |
| :--- | :--- |
| `code` | The room code |

**Response `200`**
```json
{
  "success": true,
  "data": {
    "participants": [
      {
        "id": 5,
        "roomId": 1,
        "role": "PARTICIPANT",
        "status": "PENDING",
        "joinedAt": null,
        "createdAt": "...",
        "user": { "id": 2, "name": "Bob", "email": "bob@example.com", ... }
      }
    ]
  }
}
```

**Errors**
| Status | Message |
| :--- | :--- |
| 404 | Room not found. |
| 403 | You are not a participant of this room. |

---

#### `PATCH /api/rooms/:code/participants/:participantId`

Approves or rejects a `PENDING` participant. Host only.

- `approve` → participant status becomes `ACTIVE`, `joinedAt` is set to the current time
- `reject` → participant status becomes `REJECTED`

**URL params**
| Param | Description |
| :--- | :--- |
| `code` | The room code |
| `participantId` | The participant's numeric ID |

**Request body**
| Field | Type | Required | Values |
| :--- | :--- | :--- | :--- |
| `action` | string | ✅ | `"approve"` or `"reject"` |

**Response `200`**
```json
{
  "success": true,
  "message": "Participant approved successfully.",
  "data": {
    "participant": {
      "id": 5,
      "status": "ACTIVE",
      "role": "PARTICIPANT",
      "joinedAt": "...",
      "user": { "id": 2, "name": "Bob", "email": "bob@example.com", ... }
    }
  }
}
```

**Errors**
| Status | Message |
| :--- | :--- |
| 404 | Room not found. |
| 403 | Only the host can approve or reject participants. |
| 404 | Participant not found in this room. |
| 400 | Participant is not in a pending state (current status: active). |
| 400 | Invalid participant ID. |

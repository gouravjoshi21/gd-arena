# Database Setup, Schema & Migration Guide

This document covers schema models, configuration, and troubleshooting steps required for Prisma 7 and MySQL/MariaDB in GD Arena (`apps/backend`).

---

## 1. Schema Overview

The database schema (`apps/backend/prisma/schema.prisma`) models the GD Arena group discussion platform across three domains:

### Authentication & Users
- **`User`**: Account details (email, password hash, role).
- **`Avatar`**: Preset profile avatar images.
- **`RefreshToken`**: Cryptographically hashed session tokens supporting automatic rotation and revocation.
- **`PasswordResetToken`**: One-time tokens with expiration timestamps for password recovery.

### Rooms & Sessions
- **`Room`**: Discussion session created by a host user (`WAITING`, `ACTIVE`, `COMPLETED`, `CANCELED`).
- **`Participant`**: Junction connecting users to rooms with status (`WAITING`, `ACTIVE`, `LEFT`, `REJECTED`).

### Analysis & Reports
- **`AudioChunk`**: Audio recordings uploaded during discussion chunks, tracking storage provider, status, transcript, and confidence scores.
- **`MeetingReport`**: Aggregated discussion summary, key points, and full concatenated transcript.
- **`ParticipantResult`**: Final discussion scores, strengths, improvement areas, behavioral classification (`LEADER`, `BALANCED_DOMINANT`, `PASSIVE`), and qualitative feedback.
- **`ParticipantFeature`**: Extracted speech metrics (speaking time, turns, pauses, filler words, grammar errors, vocabulary richness, interruption count, clarity score, leadership score).

---

## 2. Prisma 7 Configuration (`prisma.config.js`)

In Prisma 7, the `url` property is deprecated inside `schema.prisma`. Database connection URLs must be configured in `prisma.config.js` (or `prisma.config.ts`).

To maintain `.env` as the single source of truth for connection secrets, Node 20+'s native `process.loadEnvFile()` is used:

**`apps/backend/prisma/schema.prisma`**:
```prisma
datasource db {
  provider = "mysql"
}
```

**`apps/backend/prisma.config.js`**:
```javascript
import { defineConfig } from "@prisma/config";
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL, 
  },
});
```

---

## 3. Database Commands

Always run database management commands from `apps/backend`:

```bash
cd apps/backend

# Generate Prisma Client (after modifying schema.prisma)
npm run db:generate

# Create and apply new migrations in development
npm run db:migrate

# Push schema directly to database (useful for quick prototyping without migrations)
npm run db:push

# Open the visual database inspector GUI
npm run db:studio
```

---

## 4. Troubleshooting & Common Issues

### MySQL User Permissions (Shadow Database)
When running `prisma migrate dev`, Prisma attempts to create a "shadow database" to detect schema drift. If you encounter:
```text
Error code: P1010. User was denied access on the database prisma_migrate_shadow_db...
```
It means your database user lacks the `CREATE DATABASE` privilege.

**Solution:**
Log into MySQL as root and grant privileges to your user:
```bash
sudo mysql -u root -p
```
```sql
GRANT CREATE, DROP, REFERENCES, ALTER ON *.* TO 'nextuser'@'localhost';
FLUSH PRIVILEGES;
```

---

### Unknown Authentication Plugin (`caching_sha2_password`)
MySQL 8+ defaults to `caching_sha2_password`, which may occasionally cause handshake issues with certain drivers.

**Solution:**
Switch the user to standard password authentication:
```sql
ALTER USER 'nextuser'@'localhost' IDENTIFIED WITH mysql_native_password BY 'password';
FLUSH PRIVILEGES;
```

---

### Handling Database Schema Drift
If you see:
```text
Drift detected: Your database schema is not in sync with your migration history.
```
This means tables exist in your database that lack corresponding Prisma migration files.

**Solution:**
Reset the database schema cleanly. **Note: All existing development data will be reset.**
```bash
cd apps/backend
npx prisma migrate reset
npm run db:migrate
```

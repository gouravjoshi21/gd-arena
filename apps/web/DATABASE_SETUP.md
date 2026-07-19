# Database Setup & Migration Guide

This document covers the essential troubleshooting and setup steps required for configuring Prisma 7 with a MySQL database in this Next.js project.

## 1. MySQL User Permissions (Shadow Database)
When running `prisma migrate dev`, Prisma automatically attempts to create a "shadow database" to detect schema changes. If you encounter an error like `Error code: P1010. User was denied access on the database prisma_migrate_shadow_db...`, it means your database user lacks the `CREATE DATABASE` privilege.

**Solution:**
Log into MySQL as root and grant the necessary permissions to your user:
```bash
sudo mysql -u root -p
```
```sql
GRANT CREATE, DROP, REFERENCES, ALTER ON *.* TO 'nextuser'@'localhost';
FLUSH PRIVILEGES;
```

## 2. Unknown Authentication Plugin (`sha256_password`)
MySQL 8 defaults to a newer authentication plugin (`caching_sha2_password` or `sha256_password`), which is not always supported natively by the Node.js Prisma underlying drivers.

**Solution:**
Change your database user's authentication method to standard `mysql_native_password`:
```sql
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'root';
FLUSH PRIVILEGES;
```

## 3. Prisma 7 Configuration: Using `.env` as the Single Source of Truth
In Prisma 7, the `url` property is **deprecated** inside `schema.prisma`. Prisma now requires configuration to live in `prisma.config.ts`. However, to strictly maintain `.env` as the single source of truth for secrets, we use Node 20+'s native `process.loadEnvFile()`.

**`prisma/schema.prisma`**:
```prisma
// Remove the 'url' property entirely
datasource db {
  provider = "mysql"
}
```

**`prisma.config.ts`**:
```typescript
import { defineConfig } from "@prisma/config";
import fs from "fs";

// Load .env variables natively if the file exists (Node 20.6+)
if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  datasource: {
    // Falls back seamlessly to the .env file
    url: process.env.DATABASE_URL!, 
  },
});
```

## 4. Handling Database Schema Drift
If you see a message stating: `Drift detected: Your database schema is not in sync with your migration history.`, this means tables exist in your database that Prisma does not have migration records for.

**Solution:**
Reset the database schema cleanly. **Note: All existing data will be lost.**
```bash
npx prisma migrate reset
```
After successful reset, generate your initial migration:
```bash
npm run db:migrate
```

## 5. Next.js Hot Reloading & Missing Packages
If your Next.js application crashes with a `Module not found: Can't resolve '@prisma/adapter-mariadb'` error after fixing database configurations:
1. Ensure the package is installed: `npm install @prisma/adapter-mariadb`
2. Next.js dev server may not pick up new `node_modules` dependencies immediately via hot-reload.
3. Restart your dev server by stopping it (`Ctrl + C`) and running `npm run dev` again.

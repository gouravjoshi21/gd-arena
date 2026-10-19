import pkg from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env, isProduction } from "../config/env.js";

const PrismaClient = pkg.PrismaClient || pkg.default?.PrismaClient;

// Avoid creating multiple PrismaClient instances during development hot reloads.
const globalForPrisma = globalThis;

/**
 * Parses a mysql:// connection URL into a config object for PrismaMariaDb.
 * Format: mysql://user:password@host:port/database
 */
function parseDatabaseUrl(url) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 3306,
    user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    database: parsed.pathname.replace(/^\//, ""),
    connectionLimit: 10,
    allowPublicKeyRetrieval: true,
  };
}

function createPrismaClient() {
  const config = parseDatabaseUrl(env.DATABASE_URL);
  const adapter = new PrismaMariaDb(config);
  return new PrismaClient({
    adapter,
    log: isProduction ? ["error", "warn"] : ["error", "warn"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

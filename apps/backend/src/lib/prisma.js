import pkg from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import mariadb from "mariadb";
import { env, isProduction } from "../config/env.js";

const PrismaClient = pkg.PrismaClient || pkg.default?.PrismaClient;

// Avoid creating multiple PrismaClient or Pool instances during development hot reloads.
const globalForPrisma = globalThis;

/**
 * Parses a mysql:// connection URL into a config object for PrismaMariaDb.
 * Format: mysql://user:password@host:port/database
 */
function parseDatabaseUrl(url) {
  const parsed = new URL(url);
  const connectionLimitParam = parsed.searchParams.get("connection_limit");
  const connectionLimit = connectionLimitParam ? parseInt(connectionLimitParam, 10) : 5;

  return {
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 3306,
    user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    database: parsed.pathname.replace(/^\//, ""),
    connectionLimit,
    minimumIdle: 0, // Do not hold idle connections open; scale to 0 when inactive
    idleTimeout: 30, // Close idle connections after 30 seconds of inactivity
    acquireTimeout: 10000,
    allowPublicKeyRetrieval: true,
  };
}

function createPrismaClient() {
  const config = parseDatabaseUrl(env.DATABASE_URL);
  const pool = globalForPrisma.mariadbPool ?? mariadb.createPool(config);
  globalForPrisma.mariadbPool = pool;

  const adapter = new PrismaMariaDb(pool);
  return new PrismaClient({
    adapter,
    log: isProduction ? ["error", "warn"] : ["error", "warn"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// Always keep singleton references on globalThis to avoid multiple connection pools
globalForPrisma.prisma = prisma;

/**
 * Cleanly disconnects Prisma and ends the underlying MariaDB connection pool.
 */
export async function disconnectPrisma() {
  await prisma.$disconnect().catch(() => {});
  if (globalForPrisma.mariadbPool && !globalForPrisma.mariadbPool.closed) {
    await globalForPrisma.mariadbPool.end().catch(() => {});
  }
}

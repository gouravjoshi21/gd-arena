import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env, isProduction } from "../config/env.js";

// Avoid creating multiple PrismaClient instances during development hot reloads.
const globalForPrisma = globalThis;

function createPrismaClient() {
  // Prisma 7 requires a driver adapter. PrismaMariaDb accepts the connection URL directly.
  const adapter = new PrismaMariaDb(env.DATABASE_URL);
  return new PrismaClient({
    adapter,
    log: isProduction ? ["error", "warn"] : ["query", "error", "warn"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

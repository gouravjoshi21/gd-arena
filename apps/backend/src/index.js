import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma, disconnectPrisma } from "./lib/prisma.js";
import { reconcileActiveRooms } from "./services/room.service.js";

const app = createApp();

async function main() {
  // Verify the database connection on boot.
  await prisma.$connect();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // Reconcile any existing abandoned/expired active rooms on server boot
  reconcileActiveRooms().catch((err) => {
    console.warn("[RoomReconciliation] Boot notice:", err.message);
  });

  // Periodically check and auto-complete abandoned / empty / expired active rooms every 15 seconds
  const cleanupInterval = setInterval(() => {
    reconcileActiveRooms().catch((err) => {
      console.warn("[RoomReconciliation] Interval notice:", err.message);
    });
  }, 15000);

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    clearInterval(cleanupInterval);
    server.close(() => {
      console.log("HTTP server closed.");
    });
    await disconnectPrisma();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch(async (err) => {
  console.error("Failed to start server:", err);
  await disconnectPrisma();
  process.exit(1);
});

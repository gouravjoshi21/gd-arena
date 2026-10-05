import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./utils/prisma.js";

const app = createApp();

async function main() {
  // Verify the database connection on boot.
  await prisma.$connect();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(() => {
      console.log("HTTP server closed.");
    });
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  void prisma.$disconnect();
  process.exit(1);
});

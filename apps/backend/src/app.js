import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env, isProduction } from "./config/env.js";
import routes from "./routes/index.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.middleware.js";

export function createApp() {
  const app = express();

  // Security & parsing middleware
  app.use(helmet());
  const allowedOrigins = env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, server-to-server) or Cloudflare tunnels
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          origin.endsWith(".trycloudflare.com")
        ) {
          return callback(null, true);
        }
        return callback(new Error(`CORS error: Origin ${origin} is not allowed`));
      },
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Logging
  app.use(morgan(isProduction ? "combined" : "dev"));

  // Routes
  app.use("/api", routes);

  // 404 + global error handling (registered last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import fs from "fs";
import { z } from "zod";

// Load environment variables from a local .env file if present.
if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  CLIENT_ORIGIN: z.string().default("http://localhost:3000,http://localhost:5173"),

  // Auth
  JWT_SECRET_KEY: z
    .string()
    .min(16, "JWT_SECRET_KEY must be at least 16 characters"),
  ACCESS_TOKEN_EXPIRY: z.string().default("7d"),
  REFRESH_TOKEN_EXPIRY_DAYS: z.coerce.number().default(7),

  // Email (SMTP) — all optional; falls back to console logging when unset
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default("no-reply@localhost"),

  // Frontend base URL used to build links (reset password, etc.)
  APP_URL: z.string().default("http://localhost:3000"),

  // LiveKit Cloud / Server
  LIVEKIT_URL: z.string().optional(),
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),
  BACKEND_URL: z.string().default("http://localhost:3001"),
  ML_API_URL: z.string().default("http://localhost:8000"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === "production";
export const isDevelopment = env.NODE_ENV === "development";

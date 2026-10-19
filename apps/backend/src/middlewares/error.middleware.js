import { ApiError } from "../utils/api-error.js";
import { isProduction } from "../config/env.js";
import { z } from "zod";

// 404 handler for unmatched routes.
export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Global error handler. Every thrown error (from controllers, services, or
 * Express itself) lands here and is turned into a consistent JSON response.
 * Must keep all 4 parameters so Express detects it as an error handler.
 */
export function errorHandler(err, _req, res, _next) {
  // Zod validation errors thrown directly (not wrapped in ApiError).
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.flatten().fieldErrors,
    });
  }

  // Our own structured API errors.
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
  }

  // Prisma errors — surface a clean 400 for known constraint failures.
  if (isPrismaError(err)) {
    console.error("Prisma error:", err);
    if (err.meta?.driverAdapterError?.cause) {
      console.error("Prisma driver adapter cause:", err.meta.driverAdapterError.cause);
    }
    return res.status(400).json({
      success: false,
      message: "Database operation failed",
    });
  }

  // Anything else — log it and return a generic 500.
  console.error("Unhandled error:", err);
  return res.status(500).json({
    success: false,
    message: isProduction
      ? "Internal server error"
      : err?.message ?? "Unknown error",
  });
}

function isPrismaError(err) {
  return (
    typeof err === "object" &&
    err !== null &&
    typeof err.name === "string" &&
    err.name.startsWith("Prisma")
  );
}

import { verifyAccessToken } from "../lib/jwt.js";
import { ApiError } from "../utils/api-error.js";

/**
 * Protects a route by requiring a valid access token in the
 * `Authorization: Bearer <token>` header. On success, attaches the decoded
 * payload to `req.user`.
 */
export function authenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(ApiError.unauthorized("Missing or invalid authorization header."));
  }

  const token = header.slice("Bearer ".length).trim();
  verifyAccessToken(token)
    .then((payload) => {
      if (!payload) {
        return next(ApiError.unauthorized("Invalid or expired access token."));
      }
      req.user = payload;
      next();
    })
    .catch(() => next(ApiError.unauthorized("Invalid or expired access token.")));
}

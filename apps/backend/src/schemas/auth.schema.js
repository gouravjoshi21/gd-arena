import { z } from "zod";

// bcrypt accepts up to 72 bytes — cap passwords accordingly.
export const registerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(72),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(72),
});

export const refreshSchema = z.object({
  // The refresh token is normally read from the httpOnly cookie; this is a fallback
  // for clients that prefer to send it in the body.
  refreshToken: z.string().min(1).optional(),
});

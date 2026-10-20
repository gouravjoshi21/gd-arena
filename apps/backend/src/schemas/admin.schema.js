import { z } from "zod";

export const reviewRoomSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  reason: z.string().max(500).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["ADMIN", "USER"]).nullable(),
});

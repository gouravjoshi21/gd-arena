import { z } from "zod";

export const createRoomSchema = z.object({
  name: z.string().min(1, "Room name is required.").max(255),
  topic: z.string().min(1, "Topic is required.").max(500),
  description: z.string().max(1000).optional(),
  duration: z
    .number({ invalid_type_error: "Duration must be a number." })
    .int("Duration must be a whole number.")
    .min(5, "Duration must be at least 5 minutes.")
    .max(480, "Duration cannot exceed 480 minutes (8 hours)."),
});

export const joinRoomSchema = z.object({
  code: z.string().min(1, "Room code is required.").max(20),
});

export const reviewParticipantSchema = z.object({
  action: z.enum(["approve", "reject"], {
    errorMap: () => ({ message: 'Action must be "approve" or "reject".' }),
  }),
});

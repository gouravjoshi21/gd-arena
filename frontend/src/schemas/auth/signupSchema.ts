import { z } from "zod";

export const signupSchema = z
    .object({
        email: z
            .string()
            .min(1, "Email is required.")
            .email("Please enter a valid email address."),

        password: z
            .string()
            .min(6, "Password must be at least 6 characters long."),

        confirmPassword: z
            .string()
            .min(1, "Confirm Password is required."),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });

export type SignupFormValues = z.infer<typeof signupSchema>;
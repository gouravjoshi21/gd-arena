"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { signupSchema, loginSchema } from "@/schemas/auth";
import type { SignupFormValues, LoginFormValues } from "@/schemas/auth";
import { cookies } from "next/headers";
import { signJwt } from "@/lib/auth";

type ActionResult = { success: boolean; message?: string };

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7, // 7 days
  path: "/",
} as const;

export async function signupUserAction(data: SignupFormValues): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, message: "Invalid form data." };
  }

  try {
    const existingUser = await db.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (existingUser) {
      return { success: false, message: "An account with this email already exists." };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);
    const name = parsed.data.email.split("@")[0];

    const user = await db.user.create({
      data: {
        name,
        email: parsed.data.email,
        password: hashedPassword,
      },
    });

    const token = await signJwt({ id: user.id, email: user.email });
    const cookieStore = await cookies();
    cookieStore.set("session", token, SESSION_COOKIE_OPTIONS);

    return { success: true };
  } catch (error) {
    console.error("[signupUserAction]", error);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

export async function loginUserAction(data: LoginFormValues): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, message: "Invalid form data." };
  }

  try {
    const user = await db.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user) {
      return { success: false, message: "Invalid email or password." };
    }

    const passwordMatch = await bcrypt.compare(parsed.data.password, user.password);
    if (!passwordMatch) {
      return { success: false, message: "Invalid email or password." };
    }

    const token = await signJwt({ id: user.id, email: user.email });
    const cookieStore = await cookies();
    cookieStore.set("session", token, SESSION_COOKIE_OPTIONS);

    return { success: true };
  } catch (error) {
    console.error("[loginUserAction]", error);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

export async function logoutUserAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { isEmailEnabled, sendEmail, siteUrl } from "@/lib/mailer";
import { RESEND_AFTER_MS, confirmVerificationCode, hashSecret, sendVerificationCode } from "@/lib/emailVerification";

const registerSchema = z
  .object({
    name: z.string().min(1).max(255),
    email: z.string().email().max(255),
    password: z.string().min(8),
    passwordConfirmation: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords do not match.",
    path: ["passwordConfirmation"],
  });

export type ActionResult = { success: true } | { success: false; error: string; field?: string };

export type RegisterResult = { success: true; needsVerification: boolean } | { success: false; error: string; field?: string };

export async function registerUser(input: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { success: false, error: issue.message, field: String(issue.path[0]) };
  }

  const { name, email, password } = parsed.data;

  const needsVerification = isEmailEnabled();

  const existing = await prisma.user.findUnique({ where: { email }, include: { _count: { select: { orders: true } } } });
  // An unverified, unused account proves nothing: someone may have typed this address by mistake. The
  // person signing up now can take it over, because they still need the code sent to the inbox.
  const claimable =
    needsVerification && existing && existing.role === "customer" && !existing.emailVerifiedAt && existing._count.orders === 0;
  if (existing && !claimable) {
    return { success: false, error: "This email has already been taken.", field: "email" };
  }

  const hashed = await bcrypt.hash(password, 10);
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { name, password: hashed } });
  } else {
    await prisma.user.create({ data: { name, email, password: hashed, role: "customer" } });
  }

  if (needsVerification) {
    try {
      await sendVerificationCode(email);
    } catch (error) {
      console.error("Could not send verification code", error);
      return { success: false, error: "We couldn't send a verification code to this email. Please check the address and try again." };
    }
  }

  return { success: true, needsVerification };
}

const verifyEmailSchema = z.object({ email: z.string().email(), code: z.string().trim().regex(/^\d{6}$/) });

export async function verifyEmail(input: unknown): Promise<ActionResult> {
  const parsed = verifyEmailSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Enter the 6-digit code from your email." };

  const verified = await confirmVerificationCode(parsed.data.email, parsed.data.code);
  return verified ? { success: true } : { success: false, error: "That code is incorrect or has expired. Try again or request a new one." };
}

export async function resendVerificationCode(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ email: z.string().email() }).safeParse(input);
  if (!parsed.success || !isEmailEnabled()) return { success: false, error: "We couldn't send a new code. Please try again later." };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user && !user.emailVerifiedAt) {
    try {
      await sendVerificationCode(user.email);
    } catch (error) {
      console.error("Could not send verification code", error);
      return { success: false, error: "We couldn't send a new code. Please try again later." };
    }
  }
  return { success: true };
}

const forgotPasswordSchema = z.object({ email: z.string().email() });

/** The reset link only ever travels by email. Never return it to the browser: anyone can type any address here. */
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (!isEmailEnabled()) {
    return { success: false, error: "Password reset isn't available right now. Please contact us and we'll help you." };
  }

  // Runs after the response, so the reply takes equally long whether or not the account exists.
  const { email } = parsed.data;
  after(async () => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) return;
      const recent = await prisma.passwordResetToken.findUnique({ where: { email } });
      if (recent && Date.now() - recent.createdAt.getTime() < RESEND_AFTER_MS) return;

      const token = crypto.randomBytes(32).toString("hex");
      const fresh = { token: hashSecret(token), createdAt: new Date() };
      await prisma.passwordResetToken.upsert({ where: { email }, update: fresh, create: { email, ...fresh } });

      const url = `${siteUrl()}/reset-password/${token}?email=${encodeURIComponent(email)}`;
      await sendEmail({
        to: email,
        subject: "Reset your Embodied password",
        text: `Open this link to choose a new password:\n\n${url}\n\nThe link expires in ${RESET_TOKEN_TTL_MINUTES} minutes. If you didn't ask for this, you can ignore this email.`,
      });
    } catch (error) {
      console.error("Could not send password reset email", error);
    }
  });

  return { success: true };
}

// Matches Laravel's default `auth.passwords.users.expire`.
const RESET_TOKEN_TTL_MINUTES = 60;

const resetPasswordSchema = z
  .object({
    token: z.string(),
    email: z.string().email(),
    password: z.string().min(8),
    passwordConfirmation: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords do not match.",
    path: ["passwordConfirmation"],
  });

export async function resetPassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { success: false, error: issue.message, field: String(issue.path[0]) };
  }

  const { token, email, password } = parsed.data;
  const record = await prisma.passwordResetToken.findUnique({ where: { email } });
  const expired = record ? Date.now() - record.createdAt.getTime() > RESET_TOKEN_TTL_MINUTES * 60 * 1000 : true;
  if (!record || record.token !== hashSecret(token) || expired) {
    return { success: false, error: "This password reset link is invalid or has expired." };
  }

  const hashed = await bcrypt.hash(password, 10);
  await prisma.user.update({ where: { email }, data: { password: hashed, emailVerifiedAt: new Date() } });
  await prisma.passwordResetToken.delete({ where: { email } });

  return { success: true };
}

const confirmPasswordSchema = z.object({ password: z.string().min(1) });

export async function confirmCurrentPassword(input: unknown): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Not authenticated." };
  }

  const parsed = confirmPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Please enter your password." };
  }

  const user = await prisma.user.findUnique({ where: { id: Number(session.user.id) } });
  if (!user) {
    return { success: false, error: "User not found." };
  }

  const valid = await bcrypt.compare(parsed.data.password, user.password);
  if (!valid) {
    return { success: false, error: "The password is incorrect.", field: "password" };
  }

  const cookieStore = await cookies();
  cookieStore.set("pwd_confirmed", "1", {
    httpOnly: true,
    maxAge: 60 * 60 * 3,
    path: "/",
    sameSite: "lax",
  });

  return { success: true };
}

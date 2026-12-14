"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { EmailNotVerified, signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { safeRedirectPath } from "@/lib/redirect";
import { sendVerificationCode } from "@/lib/emailVerification";

export type LoginState = { error?: string; email?: string; needsVerification?: boolean } | null;

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (error instanceof EmailNotVerified) {
      try {
        await sendVerificationCode(email);
      } catch (mailError) {
        console.error("Could not send verification code", mailError);
        return { error: "We couldn't send your verification code. Please try again in a moment.", email };
      }
      return { email, needsVerification: true };
    }
    if (error instanceof AuthError) {
      return { error: "These credentials do not match our records.", email };
    }
    throw error;
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { role: true } });
  const fallback = user?.role === "admin" ? "/dashboard" : "/";

  redirect(safeRedirectPath(formData.get("redirect"), fallback));
}

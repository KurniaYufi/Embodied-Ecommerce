import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
export const RESEND_AFTER_MS = 60 * 1000;

/** Keyed hash, so a leaked table does not reveal usable codes or tokens. */
export function hashSecret(value: string): string {
  return crypto.createHmac("sha256", process.env.AUTH_SECRET!).update(value).digest("hex");
}

/** Emails a fresh code, unless one was sent within the last minute. */
export async function sendVerificationCode(email: string): Promise<void> {
  const current = await prisma.emailVerificationCode.findUnique({ where: { email } });
  if (current && Date.now() - current.createdAt.getTime() < RESEND_AFTER_MS) return;

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  const fresh = { codeHash: hashSecret(`${email}:${code}`), attempts: 0, createdAt: new Date() };
  await prisma.emailVerificationCode.upsert({ where: { email }, update: fresh, create: { email, ...fresh } });

  try {
    await sendEmail({
      to: email,
      subject: `${code} is your Embodied verification code`,
      text: `Your verification code is ${code}\n\nEnter it on the Embodied website to confirm your email. The code expires in 15 minutes.\n\nIf you didn't create an account, you can ignore this email.`,
    });
  } catch (error) {
    // Let the customer retry straight away instead of waiting out the resend delay.
    await prisma.emailVerificationCode.deleteMany({ where: { email } });
    throw error;
  }
}

/** Checks a code and marks the account as verified. Each code allows a handful of guesses. */
export async function confirmVerificationCode(email: string, code: string): Promise<boolean> {
  // Count the attempt before comparing, so parallel guesses cannot exceed the limit.
  const counted = await prisma.emailVerificationCode.updateMany({
    where: { email, attempts: { lt: MAX_ATTEMPTS }, createdAt: { gte: new Date(Date.now() - CODE_TTL_MS) } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) return false;

  const matched = await prisma.emailVerificationCode.deleteMany({ where: { email, codeHash: hashSecret(`${email}:${code}`) } });
  if (matched.count === 0) return false;

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return false;
  await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
  // The inbox is proven, so earlier guest orders placed with it can join the account.
  await prisma.order.updateMany({ where: { userId: null, customerEmail: email.toLowerCase() }, data: { userId: user.id } });
  return true;
}

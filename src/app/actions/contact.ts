"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { isEmailEnabled, sendEmail } from "@/lib/mailer";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(255),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(255),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s-]{8,20})?$/, "Please enter a valid phone number."),
  message: z.string().trim().min(1, "Please enter your message.").max(3000, "Please keep your message under 3000 characters."),
  /** Honeypot: hidden from people, so only bots fill it in. */
  website: z.string().optional(),
});

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_EMAIL_PER_HOUR = 3;
const MAX_TOTAL_PER_HOUR = 60;

export type ContactResult = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

export async function sendContactMessage(input: unknown): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { success: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  const { name, email, phone, message, website } = parsed.data;
  if (website) return { success: true };

  const since = new Date(Date.now() - HOUR_MS);
  const [fromSender, total] = await Promise.all([
    prisma.contactMessage.count({ where: { email, createdAt: { gte: since } } }),
    prisma.contactMessage.count({ where: { createdAt: { gte: since } } }),
  ]);
  if (fromSender >= MAX_PER_EMAIL_PER_HOUR || total >= MAX_TOTAL_PER_HOUR) {
    return { success: false, error: "We've received several messages already. Please try again in an hour." };
  }

  await prisma.contactMessage.create({ data: { name, email, phone: phone || null, message } });
  revalidatePath("/seller/messages");

  // The message is already saved, so a mail problem must not fail the form.
  const inbox = process.env.CONTACT_EMAIL;
  if (inbox && isEmailEnabled()) {
    after(() =>
      sendEmail({
        to: inbox,
        replyTo: email,
        subject: `New message from ${name}`,
        text: `${message}\n\nFrom: ${name}\nEmail: ${email}${phone ? `\nPhone: ${phone}` : ""}`,
      }).catch((error) => console.error("Could not forward contact message", error)),
    );
  }
  return { success: true };
}

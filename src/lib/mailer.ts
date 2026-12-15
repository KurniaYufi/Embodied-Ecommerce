import nodemailer from "nodemailer";

/** True once SMTP credentials are set. Features that need email must check this first. */
export function isEmailEnabled(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Where the shop itself gets its email: new orders, payments to confirm and contact messages. */
export function shopInbox(): string | null {
  return process.env.CONTACT_EMAIL || process.env.SMTP_USER || null;
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}): Promise<void> {
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
  });
  // Addresses go in as objects so customer input is never parsed as an address list.
  await transport.sendMail({
    from: { name: "Embodied", address: process.env.EMAIL_FROM || process.env.SMTP_USER! },
    to: { name: "", address: to },
    replyTo: replyTo ? { name: "", address: replyTo } : undefined,
    subject,
    text,
    html,
  });
}

/** Site origin for links in emails. Never taken from the request, whose Host header can be forged. */
export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

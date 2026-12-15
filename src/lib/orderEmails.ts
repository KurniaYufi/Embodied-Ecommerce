import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { isEmailEnabled, sendEmail, shopInbox, siteUrl } from "@/lib/mailer";
import { PAYMENT_TIMEOUT_MINUTES } from "@/lib/orders";

const withDetails = { items: true, paymentMethod: { select: { name: true } } } satisfies Prisma.OrderInclude;
type Order = Prisma.OrderGetPayload<{ include: typeof withDetails }>;

type Message = {
  subject: string;
  heading: string;
  intro: string;
  button: { label: string; url: string };
  /** Small print under the button. */
  note?: string;
  replyTo?: string;
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/** The same content as plain text and as HTML. Mail apps need inline styles and tables. */
function render(order: Order, message: Message): { text: string; html: string } {
  const items = order.items.map((item) => ({
    name: `${item.productName}${item.size ? ` (${item.size})` : ""} x ${item.quantity}`,
    price: formatRupiah(item.price * item.quantity),
  }));
  const totals = [
    ...(order.shippingCourier ? [{ name: `Shipping, ${order.shippingCourier}`, price: formatRupiah(order.shippingCost) }] : []),
    { name: "Total", price: formatRupiah(order.subtotal + order.shippingCost) },
  ];
  const address = [order.customerName, order.customerPhone, ...order.shippingAddress.split("\n")];
  const method = order.paymentMethod?.name;

  const text = [
    message.heading,
    message.intro,
    `Order ${order.number}`,
    [...items, ...totals].map((row) => `${row.name}: ${row.price}`).join("\n"),
    ...(method ? [`Payment method: ${method}`] : []),
    `Deliver to:\n${address.join("\n")}`,
    ...(order.notes ? [`Note: ${order.notes}`] : []),
    `${message.button.label}:\n${message.button.url}`,
    ...(message.note ? [message.note] : []),
  ].join("\n\n");

  const row = (cells: { name: string; price: string }, style = "") =>
    `<tr><td style="padding:8px 0;${style}">${escapeHtml(cells.name)}</td><td align="right" style="padding:8px 0;white-space:nowrap;${style}">${escapeHtml(cells.price)}</td></tr>`;
  const lastTotal = totals.length - 1;

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;background:#efece4;padding:32px 12px;font-family:Helvetica,Arial,sans-serif;color:#262626;font-size:15px;line-height:1.6">
<table role="presentation" align="center" width="100%" style="max-width:560px;background:#fafbf5;border-collapse:collapse"><tr><td style="padding:40px 32px">
<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:22px;letter-spacing:6px">EMBODIED</p>
<h1 style="margin:36px 0 0;font-family:Georgia,serif;font-size:26px;font-weight:normal;line-height:1.3">${escapeHtml(message.heading)}</h1>
<p style="margin:12px 0 0;color:#4d403a">${escapeHtml(message.intro)}</p>
<p style="margin:28px 0"><a href="${escapeHtml(message.button.url)}" style="display:inline-block;background:#262626;color:#fafbf5;padding:14px 28px;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase">${escapeHtml(message.button.label)}</a></p>
<p style="margin:0 0 8px;font-weight:bold">Order ${escapeHtml(order.number)}</p>
<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid #dfdacf;font-size:14px">
${items.map((item) => row(item)).join("")}
${totals.map((total, i) => row(total, `border-top:1px solid #dfdacf;${i === lastTotal ? "font-weight:bold;font-size:16px" : ""}`)).join("")}
</table>
${method ? `<p style="margin:20px 0 0;font-size:14px"><span style="color:#6b5f58">Payment method</span><br>${escapeHtml(method)}</p>` : ""}
<p style="margin:20px 0 0;font-size:14px"><span style="color:#6b5f58">Deliver to</span><br>${address.map(escapeHtml).join("<br>")}</p>
${order.notes ? `<p style="margin:20px 0 0;font-size:14px"><span style="color:#6b5f58">Note</span><br>${escapeHtml(order.notes)}</p>` : ""}
${message.note ? `<p style="margin:32px 0 0;border-top:1px solid #dfdacf;padding-top:16px;font-size:12px;color:#6b5f58">${escapeHtml(message.note)}</p>` : ""}
</td></tr></table></body></html>`;

  return { text, html };
}

const PRIVATE_LINK_NOTE = "Keep this link private. Anyone who has it can see your order.";

function toCustomer(order: Order, message: Omit<Message, "button" | "note">, label = "View your order") {
  // Orders placed before guest checkout have no email address.
  if (!order.customerEmail) return null;
  const full = { ...message, button: { label, url: `${siteUrl()}/orders/${order.accessToken}` }, note: PRIVATE_LINK_NOTE };
  return { to: order.customerEmail, replyTo: shopInbox() ?? undefined, subject: message.subject, ...render(order, full) };
}

function toShop(order: Order, message: Omit<Message, "button" | "note">) {
  const inbox = shopInbox();
  if (!inbox) return null;
  const url = `${siteUrl()}/seller/transactions?search=${encodeURIComponent(order.number)}`;
  // Replying answers the customer.
  return {
    to: inbox,
    replyTo: order.customerEmail ?? undefined,
    subject: message.subject,
    ...render(order, { ...message, button: { label: "Open in admin", url } }),
  };
}

export type OrderEvent = "placed" | "proof_uploaded" | "proof_replaced" | "paid" | "shipped" | "tracking" | "cancelled";

function emailsFor(event: OrderEvent, order: Order) {
  const { number, customerName } = order;
  const tracking = order.trackingNumber ? ` Your tracking number is ${order.trackingNumber}.` : "";
  switch (event) {
    case "placed":
      return [
        toCustomer(
          order,
          {
            subject: `Your Embodied order ${number}`,
            heading: "Thank you for your order",
            intro: `Hi ${customerName}, please pay within ${PAYMENT_TIMEOUT_MINUTES} minutes and upload your proof of payment, so we can hold your pieces for you.`,
          },
          "Pay now",
        ),
        toShop(order, {
          subject: `New order ${number}`,
          heading: "New order",
          intro: `${customerName} placed an order. It is waiting for payment.`,
        }),
      ];
    case "proof_uploaded":
      return [
        toCustomer(order, {
          subject: `We received your proof of payment for ${number}`,
          heading: "Proof of payment received",
          intro: `Hi ${customerName}, thank you. We're checking your payment now and will email you once it's confirmed.`,
        }),
        toShop(order, {
          subject: `Payment to confirm: ${number}`,
          heading: "A payment is waiting for you",
          intro: `${customerName} uploaded a proof of payment. Check that the money arrived, then click Confirm payment.`,
        }),
      ];
    case "proof_replaced":
      return [
        toShop(order, {
          subject: `New proof of payment: ${number}`,
          heading: "The proof of payment was replaced",
          intro: `${customerName} uploaded a different proof of payment. Please check the new one.`,
        }),
      ];
    case "paid":
      return [
        toCustomer(order, {
          subject: `Payment confirmed for ${number}`,
          heading: "Payment confirmed",
          intro: `Hi ${customerName}, we've received your payment and are preparing your order.`,
        }),
      ];
    case "shipped":
      return [
        toCustomer(order, {
          subject: `Your order ${number} is on its way`,
          heading: "Your order is on its way",
          intro: `Hi ${customerName}, your order has been shipped${order.shippingCourier ? ` with ${order.shippingCourier}` : ""}.${tracking}`,
        }),
      ];
    case "tracking":
      return [
        toCustomer(order, {
          subject: `Tracking number for ${number}`,
          heading: "Follow your parcel",
          intro: `Hi ${customerName}, you can now follow your order${order.shippingCourier ? ` with ${order.shippingCourier}` : ""}.${tracking}`,
        }),
      ];
    case "cancelled":
      return [
        toCustomer(order, {
          subject: `Your order ${number} was cancelled`,
          heading: "Your order was cancelled",
          intro: `Hi ${customerName}, this order has been cancelled. If you already paid or have a question, just reply to this email.`,
        }),
      ];
  }
}

/** Emails the customer and the shop after the response is sent, so a mail problem never blocks an order. */
export function notifyOrder(event: OrderEvent, orderId: number): void {
  if (!isEmailEnabled()) return;
  after(async () => {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: withDetails });
    if (!order) return;
    const emails = emailsFor(event, order).filter((email) => email !== null);
    const results = await Promise.allSettled(emails.map((email) => sendEmail(email)));
    for (const result of results) {
      if (result.status === "rejected") console.error(`Could not send "${event}" email for order ${order.number}`, result.reason);
    }
  });
}

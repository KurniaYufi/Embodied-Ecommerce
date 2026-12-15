"use server";

import { OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FORBIDDEN, isAdmin } from "@/lib/authz";
import { notifyOrder } from "@/lib/orderEmails";
import { setOrderStatus } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export type ActionResult = { success: true } | { success: false; error: string };

const trackingSchema = z.string().trim().max(60, "The tracking number is too long.");

/** `trackingNumber` is used when an order is marked as shipped; leave it out to keep the saved one. */
export async function updateOrderStatus(orderId: number, status: string, trackingNumber?: string): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = z.enum(OrderStatus).safeParse(status);
  if (!parsed.success) return { success: false, error: "Invalid status." };

  if (trackingNumber !== undefined) {
    const tracking = trackingSchema.safeParse(trackingNumber);
    if (!tracking.success) return { success: false, error: tracking.error.issues[0].message };
    await prisma.order.update({ where: { id: orderId }, data: { trackingNumber: tracking.data || null } });
  }

  // Only a real change counts, so saving twice doesn't email the customer twice.
  const changed = await setOrderStatus(orderId, parsed.data);
  if (changed && (status === "paid" || status === "shipped" || status === "cancelled")) notifyOrder(status, orderId);
  revalidatePath("/", "layout");
  return { success: true };
}

/** For a tracking number that is added or corrected after the order was shipped. */
export async function saveTrackingNumber(orderId: number, trackingNumber: string): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  const tracking = trackingSchema.min(1, "Please enter the tracking number.").safeParse(trackingNumber);
  if (!tracking.success) return { success: false, error: tracking.error.issues[0].message };
  const changed = await prisma.order.updateMany({
    where: { id: orderId, OR: [{ trackingNumber: null }, { trackingNumber: { not: tracking.data } }] },
    data: { trackingNumber: tracking.data },
  });
  if (changed.count > 0) notifyOrder("tracking", orderId);
  revalidatePath("/", "layout");
  return { success: true };
}

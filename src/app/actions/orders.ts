"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cancelExpiredOrders } from "@/lib/orders";
import { notifyOrder } from "@/lib/orderEmails";
import { normalizePhone } from "@/lib/phone";
import { deleteUpload, saveUpload } from "@/lib/uploads";

export type ActionResult = { success: true } | { success: false; error: string };

const trackSchema = z.object({
  number: z.string().trim().toUpperCase().min(1, "Enter your order number.").max(40),
  phone: z.string().trim().min(1, "Enter your phone number.").max(30),
});

export type TrackResult = { success: true; accessToken: string } | { success: false; error: string; fieldErrors?: Record<string, string> };

/** Finds an order for someone without an account. Both details must match, and a miss never says which one was wrong. */
export async function trackOrder(input: unknown): Promise<TrackResult> {
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { success: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  const phone = normalizePhone(parsed.data.phone);
  const order = await prisma.order.findUnique({
    where: { number: parsed.data.number },
    select: { accessToken: true, customerPhone: true },
  });
  if (!order || !phone || normalizePhone(order.customerPhone) !== phone) {
    return { success: false, error: "We couldn't find an order with those details. Please check your order number and phone number." };
  }
  return { success: true, accessToken: order.accessToken };
}

/** Saves a guest order to the signed-in account. Holding the private order link is the proof of ownership. */
export async function claimOrder(token: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Please log in first." };

  const claimed = await prisma.order.updateMany({
    where: { accessToken: String(token), userId: null },
    data: { userId: Number(session.user.id) },
  });
  if (claimed.count === 0) return { success: false, error: "This order is already saved to an account." };

  revalidatePath(`/orders/${token}`);
  revalidatePath("/account/orders");
  return { success: true };
}

const ALLOWED_PROOF_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export async function uploadPaymentProof(token: string, formData: FormData): Promise<ActionResult> {
  const order = await prisma.order.findUnique({ where: { accessToken: token } });
  if (!order) return { success: false, error: "Order not found." };

  await cancelExpiredOrders(order.id);
  const fresh = await prisma.order.findUniqueOrThrow({ where: { accessToken: token } });

  if (!["pending_payment", "awaiting_confirmation"].includes(fresh.status)) {
    return { success: false, error: "This order can no longer accept a new payment proof." };
  }

  const paymentMethodId = Number(formData.get("payment_method_id"));
  const file = formData.get("proof") as File | null;

  if (!paymentMethodId || !file || typeof file === "string" || file.size === 0) {
    return { success: false, error: "Please choose a payment method and upload a proof image." };
  }
  if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
    return { success: false, error: "The proof must be a JPG, PNG, WEBP or HEIC image." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { success: false, error: "The proof image must not be larger than 5MB." };
  }

  const method = await prisma.paymentMethod.findFirst({ where: { id: paymentMethodId, isActive: true } });
  if (!method) {
    return { success: false, error: "That payment method is no longer available. Please choose another." };
  }

  const path = await saveUpload(file, "payment-proofs");

  // The shop may have handled or cancelled the order during the upload.
  const updated = await prisma.order.updateMany({
    where: { id: fresh.id, status: fresh.status },
    data: {
      paymentMethodId,
      paymentProofPath: path,
      paymentProofUploadedAt: new Date(),
      status: "awaiting_confirmation",
    },
  });
  if (updated.count === 0) {
    await deleteUpload(path);
    return { success: false, error: "This order just changed. Please refresh the page." };
  }
  if (fresh.paymentProofPath) await deleteUpload(fresh.paymentProofPath);
  notifyOrder(fresh.paymentProofPath ? "proof_replaced" : "proof_uploaded", fresh.id);

  revalidatePath(`/orders/${token}`);
  revalidatePath("/seller/transactions");
  return { success: true };
}

export async function submitReview(
  token: string,
  productId: number,
  rating: number
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "You must be logged in." };

  const order = await prisma.order.findUnique({
    where: { accessToken: token },
    include: { items: true },
  });
  if (!order) return { success: false, error: "Order not found." };
  if (order.userId !== Number(session.user.id)) return { success: false, error: "Forbidden." };
  if (order.status !== "completed") return { success: false, error: "This order is not completed yet." };

  const purchasedProductIds = order.items.map((i) => i.productId).filter((id): id is number => id !== null);
  if (!purchasedProductIds.includes(productId)) {
    return { success: false, error: "You can only review products you purchased." };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { success: false, error: "Rating must be between 1 and 5." };
  }

  await prisma.review.upsert({
    where: { userId_productId: { userId: Number(session.user.id), productId } },
    update: { rating, orderId: order.id },
    create: { userId: Number(session.user.id), productId, orderId: order.id, rating },
  });

  revalidatePath(`/orders/${token}`);
  return { success: true };
}

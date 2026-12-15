import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const PAYMENT_TIMEOUT_MINUTES = 10;

export function paymentDeadline(createdAt: Date): Date {
  return new Date(createdAt.getTime() + PAYMENT_TIMEOUT_MINUTES * 60 * 1000);
}

type StockLine = { productId: number | null; quantity: number };

/** Subtracts the items from the stock. Returns the product that has too little left, or null when all went well. */
export async function takeStock(tx: Prisma.TransactionClient, items: StockLine[]): Promise<number | null> {
  // Same order every time, so two customers buying the same products can't block each other.
  for (const { productId, quantity } of [...items].sort((a, b) => (a.productId ?? 0) - (b.productId ?? 0))) {
    if (productId === null) continue;
    const taken = await tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
    if (taken.count === 0) return productId;
  }
  return null;
}

/**
 * Changes the status and keeps the stock right: cancelling puts the items back, and reopening a cancelled
 * order takes them again. Returns false when nothing changed, e.g. because the order already has this status.
 */
export async function setOrderStatus(id: number, status: OrderStatus, onlyFrom?: OrderStatus): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order || order.status === status || (onlyFrom && order.status !== onlyFrom)) return false;

    const release = status === "cancelled" && order.stockTaken;
    const reopen = order.status === "cancelled" && !order.stockTaken;
    // Matching on the old status means only one of two simultaneous changes goes through.
    const changed = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status, ...(release ? { stockTaken: false } : reopen ? { stockTaken: true } : {}) },
    });
    if (changed.count === 0) return false;

    for (const { productId, quantity } of order.items) {
      if (productId === null) continue;
      if (release) {
        await tx.product.updateMany({ where: { id: productId }, data: { stock: { increment: quantity } } });
      } else if (reopen && (await takeStock(tx, [{ productId, quantity }])) !== null) {
        // The shop decided to honour this order although too few are left, so the stock just ends at zero.
        await tx.product.updateMany({ where: { id: productId }, data: { stock: 0 } });
      }
    }
    return true;
  });
}

/** Cancels orders that were not paid in time, which makes their items available again. */
export async function cancelExpiredOrders(orderId?: number): Promise<void> {
  const expired = await prisma.order.findMany({
    where: {
      id: orderId,
      status: "pending_payment",
      createdAt: { lt: new Date(Date.now() - PAYMENT_TIMEOUT_MINUTES * 60 * 1000) },
    },
    select: { id: true },
  });
  for (const { id } of expired) await setOrderStatus(id, "cancelled", "pending_payment");
}

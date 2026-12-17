import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const PAYMENT_TIMEOUT_MINUTES = 10;

export function paymentDeadline(createdAt: Date): Date {
  return new Date(createdAt.getTime() + PAYMENT_TIMEOUT_MINUTES * 60 * 1000);
}

export type StockLine = { productId: number | null; size: string | null; quantity: number };

/**
 * Adds `change` to the stock of one size, or of the product itself when it has no sizes, and keeps the
 * product total right. Returns false when there is too little left, or when the size is no longer sold.
 */
async function changeStock(
  tx: Prisma.TransactionClient,
  { productId, size }: { productId: number; size: string | null },
  change: number,
  { stopAtZero = false } = {},
): Promise<boolean> {
  // One change per product at a time, so two customers can't both get the last piece.
  await tx.$queryRaw`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`;
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { stock: true, sizes: { select: { id: true, stock: true, size: { select: { label: true } } } } },
  });
  if (!product) return false;

  const row = product.sizes.find((s) => s.size.label === size);
  if (product.sizes.length > 0 && !row) return false;

  let stock = (row ?? product).stock + change;
  if (stock < 0) {
    if (!stopAtZero) return false;
    stock = 0;
  }
  if (row) await tx.productSize.update({ where: { id: row.id }, data: { stock } });
  const total = row ? product.sizes.reduce((sum, s) => sum + (s.id === row.id ? stock : s.stock), 0) : stock;
  await tx.product.update({ where: { id: productId }, data: { stock: total } });
  return true;
}

/** Same order every time, so two orders with the same products can't block each other. */
function inProductOrder<T extends StockLine>(items: T[]): (T & { productId: number })[] {
  return items
    .filter((item): item is T & { productId: number } => item.productId !== null)
    .sort((a, b) => a.productId - b.productId);
}

/** Subtracts the items from the stock. Returns the line that has too little left, or null when all went well. */
export async function takeStock<T extends StockLine>(tx: Prisma.TransactionClient, items: T[]): Promise<T | null> {
  for (const item of inProductOrder(items)) {
    if (!(await changeStock(tx, item, -item.quantity))) return item;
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

    for (const item of inProductOrder(order.items)) {
      if (release) await changeStock(tx, item, item.quantity);
      // The shop decided to honour this order even if too few are left, so the stock just ends at zero.
      else if (reopen) await changeStock(tx, item, -item.quantity, { stopAtZero: true });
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

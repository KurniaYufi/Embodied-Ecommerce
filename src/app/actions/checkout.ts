"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateAccessToken, generateOrderNumber } from "@/lib/orderCode";
import { MAX_QTY_PER_LINE, cartLineKey } from "@/lib/cart";
import { notifyOrder } from "@/lib/orderEmails";
import { cancelExpiredOrders, takeStock } from "@/lib/orders";
import { resolveShipping } from "@/lib/shipping";
import { PROVINCES } from "@/lib/shippingOptions";

const HOUR_MS = 60 * 60 * 1000;
/** Anyone can order without an account, so cap how many orders one contact can place. */
const MAX_ORDERS_PER_CONTACT_PER_HOUR = 5;

// Only the product id, size and quantity are trusted from the browser. Name, price and imagery
// are always re-read from the database so a tampered cart cannot change what is charged.
const cartItemSchema = z.object({
  id: z.number().int().positive().nullable(),
  size: z.string().nullable(),
  qty: z.number().int(),
});

const shippingSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("live"), areaId: z.number().int().positive(), optionId: z.string().max(100), cost: z.number().int() }),
  z.object({ type: z.literal("fallback"), province: z.string().max(60), cost: z.number().int() }),
]);

const checkoutSchema = z.object({
  customerName: z.string().trim().min(1, "Full name is required.").max(255),
  customerEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(255),
  customerPhone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .max(30)
    .regex(/^\+?[0-9\s-]{8,20}$/, "Enter a valid phone number (8–20 digits)."),
  street: z.string().trim().min(5, "Enter your street and house number.").max(500),
  district: z.string().trim().min(1, "District is required.").max(100),
  city: z.string().trim().min(1, "City is required.").max(100),
  province: z.string().refine((value) => PROVINCES.includes(value), "Choose your province."),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Enter a 5-digit postal code."),
  paymentMethodId: z.number().int().positive().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z.array(cartItemSchema),
  shipping: shippingSchema.nullish(),
});

export type CheckoutResult =
  | { success: true; accessToken: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string>;
      /** Cart lines that could not be ordered, keyed by `${id}:${size}`. */
      itemErrors?: Record<string, string>;
      /** Courier rates are down: let the customer pick a province instead. */
      shippingFallback?: boolean;
    };

export async function submitCheckout(input: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { success: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  const { customerName, customerEmail, customerPhone, street, district, city, province, postalCode, paymentMethodId, notes, items } =
    parsed.data;
  if (items.length === 0) {
    return { success: false, error: "Your bag is empty." };
  }

  const recentOrders = await prisma.order.count({
    where: { createdAt: { gte: new Date(Date.now() - HOUR_MS) }, OR: [{ customerEmail }, { customerPhone }] },
  });
  if (recentOrders >= MAX_ORDERS_PER_CONTACT_PER_HOUR) {
    return { success: false, error: "You've placed several orders already. Please try again in an hour or contact us." };
  }

  // Null is only fine while the shop has no active payment method at all.
  const matching = await prisma.paymentMethod.count({ where: { isActive: true, ...(paymentMethodId && { id: paymentMethodId }) } });
  if (paymentMethodId ? matching === 0 : matching > 0) {
    const error = "Please choose another payment method.";
    return { success: false, error, fieldErrors: { payment: error } };
  }

  // Unpaid orders that ran out of time give their items back first.
  await cancelExpiredOrders();

  const ids = [...new Set(items.map((i) => i.id).filter((id): id is number => id !== null))];
  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: { sizes: { include: { size: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Total quantity requested per product and size, for the stock check.
  const requested = new Map<string, number>();
  for (const item of items) {
    const key = cartLineKey(item.id, item.size);
    requested.set(key, (requested.get(key) ?? 0) + item.qty);
  }

  const itemErrors: Record<string, string> = {};
  const lineItems: {
    productId: number;
    productName: string;
    size: string | null;
    price: number;
    quantity: number;
    gradient: string;
    image: string | null;
  }[] = [];
  let subtotal = 0;

  for (const item of items) {
    const key = cartLineKey(item.id, item.size);
    const product = item.id !== null ? byId.get(item.id) : undefined;

    if (!product) {
      itemErrors[key] = "This item is no longer available.";
      continue;
    }
    if (item.qty < 1 || item.qty > MAX_QTY_PER_LINE) {
      itemErrors[key] = `Quantity must be between 1 and ${MAX_QTY_PER_LINE}.`;
      continue;
    }

    const sizeLabels = product.sizes.map((ps) => ps.size.label);
    if (sizeLabels.length > 0 && (!item.size || !sizeLabels.includes(item.size))) {
      itemErrors[key] = "Please choose an available size.";
      continue;
    }
    if (sizeLabels.length === 0 && item.size) {
      itemErrors[key] = "This item does not come in sizes.";
      continue;
    }

    const stock = product.sizes.find((ps) => ps.size.label === item.size)?.stock ?? product.stock;
    if (stock <= 0) {
      itemErrors[key] = "Sold out.";
      continue;
    }
    if ((requested.get(key) ?? item.qty) > stock) {
      itemErrors[key] = `Only ${stock} left in stock.`;
      continue;
    }

    subtotal += product.price * item.qty;
    lineItems.push({
      productId: product.id,
      productName: product.name,
      size: sizeLabels.length > 0 ? item.size : null,
      price: product.price,
      quantity: item.qty,
      gradient: product.gradient,
      image: product.image,
    });
  }

  if (Object.keys(itemErrors).length > 0) {
    return {
      success: false,
      error: "Some items in your bag need attention before you can continue.",
      itemErrors,
    };
  }

  const shipping = await resolveShipping(
    parsed.data.shipping ?? null,
    lineItems.map((item) => ({ id: item.productId, qty: item.quantity })),
    { province, postalCode },
  );
  if (!shipping.ok) {
    return {
      success: false,
      error: shipping.error,
      fieldErrors: { shipping: shipping.error },
      shippingFallback: shipping.useFallback,
    };
  }

  const session = await auth();
  let soldOut: { productId: number; size: string | null } | null = null;
  const order = await prisma
    .$transaction(async (tx) => {
      soldOut = await takeStock(tx, lineItems);
      if (soldOut) throw new Error("Sold out during checkout");
      return tx.order.create({
        data: {
          userId: session?.user ? Number(session.user.id) : null,
          number: generateOrderNumber(),
          accessToken: generateAccessToken(),
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: `${street}\n${district}, ${city}\n${province} ${postalCode}`,
          paymentMethodId,
          notes: notes || null,
          subtotal,
          ...shipping.data,
          stockTaken: true,
          items: { create: lineItems },
        },
      });
    })
    .catch((error) => {
      if (!soldOut) throw error;
      return null;
    });
  if (!order) {
    // Someone else bought the last ones between the check above and now.
    const message = "Someone just bought the last of these. Please lower the quantity or remove it.";
    return {
      success: false,
      error: "Some items in your bag need attention before you can continue.",
      itemErrors: Object.fromEntries(
        lineItems
          .filter((line) => line.productId === soldOut?.productId && line.size === soldOut.size)
          .map((line) => [cartLineKey(line.productId, line.size), message]),
      ),
    };
  }

  notifyOrder("placed", order.id);
  return { success: true, accessToken: order.accessToken };
}

/** Fresh price/stock data for the items in a browser cart, used to reconcile stale carts. */
export async function getCartProducts(ids: number[]) {
  const clean = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))].slice(0, 100);
  if (clean.length === 0) return [];
  await cancelExpiredOrders();
  const products = await prisma.product.findMany({
    where: { id: { in: clean } },
    select: {
      id: true,
      slug: true,
      name: true,
      price: true,
      stock: true,
      image: true,
      gradient: true,
      sizes: { select: { stock: true, size: { select: { label: true } } } },
    },
  });
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    stock: p.stock,
    image: p.image,
    gradient: p.gradient,
    sizes: p.sizes.map((s) => ({ label: s.size.label, stock: s.stock })),
  }));
}

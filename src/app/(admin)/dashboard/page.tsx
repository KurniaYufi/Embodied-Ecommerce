import type { Metadata } from "next";
import Link from "next/link";
import { AlertIcon, CheckIcon, ChevronRightIcon, HangerIcon, ReceiptIcon, TruckIcon } from "@/components/Icons";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/adminOrders";
import { formatRupiah } from "@/lib/format";
import { isEmailEnabled } from "@/lib/mailer";
import { cancelExpiredOrders } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { getShippingSettings } from "@/lib/shipping";

export const metadata: Metadata = { title: "Home" };

/** Midnight on the first day of this month in Jakarta (UTC+7). */
function startOfMonth(): Date {
  const jakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return new Date(Date.UTC(jakarta.getUTCFullYear(), jakarta.getUTCMonth(), 1) - 7 * 60 * 60 * 1000);
}

export default async function DashboardPage() {
  await cancelExpiredOrders();
  const [toConfirm, toShip, soldOut, month, recentOrders, methods, shipping] = await Promise.all([
    prisma.order.count({ where: { status: "awaiting_confirmation" } }),
    prisma.order.count({ where: { status: "paid" } }),
    prisma.product.count({ where: { stock: { lte: 0 } } }),
    prisma.order.aggregate({
      where: { status: { in: ["paid", "shipped", "completed"] }, createdAt: { gte: startOfMonth() } },
      _sum: { subtotal: true },
      _count: true,
    }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.paymentMethod.findMany({ where: { isActive: true } }),
    getShippingSettings(),
  ]);

  const todo = [
    { count: toConfirm, label: "Payments to confirm", hint: "Check that the money arrived", href: "/seller/transactions?status=awaiting_confirmation", icon: ReceiptIcon },
    { count: toShip, label: "Orders to ship", hint: "Paid and ready to pack", href: "/seller/transactions?status=paid", icon: TruckIcon },
    { count: soldOut, label: "Products out of stock", hint: "Customers can't buy these", href: "/seller/products?show=out", icon: HangerIcon },
  ];

  const setup = [
    methods.length === 0 && { text: "No payment method is on, so customers can't pay.", href: "/seller/payment-methods", action: "Add one" },
    methods.some((method) => method.type === "qris" && !method.imagePath) && {
      text: "QRIS is on but has no QR code, so customers can't scan it.",
      href: "/seller/payment-methods",
      action: "Add the QR code",
    },
    !shipping?.enabled && { text: "Shipping is off, so customers don't pay for delivery.", href: "/seller/shipping", action: "Set up shipping" },
    !isEmailEnabled() && { text: "Emails are not set up yet, so no order emails are sent. Ask your website developer.", href: null, action: null },
  ].filter((item) => !!item);

  return (
    <div>
      <PageHeader title="Home" description="What needs your attention today." />

      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {todo.map(({ count, label, hint, href, icon: Icon }) => (
          <li key={label}>
            <Link href={href} className="card group flex h-full items-start gap-4 p-5 transition-colors hover:border-ink">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${count > 0 ? "bg-warning-soft text-warning" : "bg-success-soft text-success"}`}>
                {count > 0 ? <Icon /> : <CheckIcon />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-3xl leading-none font-medium tabular-nums">{count}</span>
                <span className="mt-2 block text-sm font-medium">{label}</span>
                <span className="block text-[13px] text-muted">{count > 0 ? hint : "Nothing to do"}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 text-muted group-hover:text-ink" />
            </Link>
          </li>
        ))}
      </ul>

      {setup.length > 0 && (
        <section className="alert alert-warning mt-6">
          <h2 className="flex items-center gap-2 font-medium">
            <AlertIcon /> Finish setting up your store
          </h2>
          <ul className="mt-2 space-y-1.5 pl-7">
            {setup.map((item) => (
              <li key={item.text}>
                {item.text}{" "}
                {item.href && (
                  <Link href={item.href} className="font-medium underline underline-offset-4">
                    {item.action}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="display text-xl">This month</h2>
        <dl className="card mt-3 grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <dt className="text-sm text-muted">Sales</dt>
            <dd className="mt-1 text-2xl font-medium tabular-nums">{formatRupiah(month._sum.subtotal ?? 0)}</dd>
            <dd className="mt-1 text-[13px] text-muted">Paid orders only, without shipping costs</dd>
          </div>
          <div className="p-5">
            <dt className="text-sm text-muted">Paid orders</dt>
            <dd className="mt-1 text-2xl font-medium tabular-nums">{month._count}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="display text-xl">Latest orders</h2>
          <Link href="/seller/transactions" className="link text-sm">
            See all orders
          </Link>
        </div>
        <div className="mt-3">
          {recentOrders.length === 0 ? (
            <EmptyState icon={<ReceiptIcon className="h-8 w-8" />} title="No orders yet">
              New orders will appear here.
            </EmptyState>
          ) : (
            <ul className="card divide-y divide-line">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/seller/transactions?search=${encodeURIComponent(order.number)}`}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-sunken/50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{order.customerName}</span>
                      <span className="block text-[13px] text-muted">{formatDateTime(order.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-4">
                      <StatusBadge status={order.status} />
                      <span className="text-sm tabular-nums">{formatRupiah(order.subtotal + order.shippingCost)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

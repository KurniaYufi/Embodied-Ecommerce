import type { Metadata } from "next";
import TransactionsManager from "@/components/admin/TransactionsManager";
import { PageHeader } from "@/components/admin/ui";
import { isAdminStatus } from "@/lib/adminOrders";
import { isEmailEnabled } from "@/lib/mailer";
import { cancelExpiredOrders } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Orders" };

export default async function SellerTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const { search = "", status: statusRaw = "", page: pageRaw } = await searchParams;
  const status = isAdminStatus(statusRaw) ? statusRaw : "";
  const page = Math.max(1, Number(pageRaw) || 1);
  const pageSize = 10;

  await cancelExpiredOrders();

  const matches = search
    ? {
        OR: [
          { customerName: { contains: search, mode: "insensitive" as const } },
          { number: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};
  const where = status ? { ...matches, status } : matches;

  const [orders, groups] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: true, paymentMethod: { select: { name: true } } },
    }),
    prisma.order.groupBy({ by: ["status"], where: matches, _count: true }),
  ]);
  const counts = Object.fromEntries(groups.map((group) => [group.status, group._count]));
  const total = status ? (counts[status] ?? 0) : groups.reduce((sum, group) => sum + group._count, 0);

  return (
    <div>
      <PageHeader title="Orders" description="Click an order to see the details and what to do next." />
      <TransactionsManager
        orders={orders.map((o) => ({
          id: o.id,
          number: o.number,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          customerEmail: o.customerEmail,
          shippingAddress: o.shippingAddress,
          notes: o.notes,
          subtotal: o.subtotal,
          shippingCost: o.shippingCost,
          shippingCourier: o.shippingCourier,
          shippingEtd: o.shippingEtd,
          shippingArea: o.shippingArea,
          paymentMethod: o.paymentMethod?.name ?? null,
          status: o.status,
          paymentProofPath: o.paymentProofPath,
          trackingNumber: o.trackingNumber,
          createdAt: o.createdAt.toISOString(),
          items: o.items.map((i) => ({
            id: i.id,
            productName: i.productName,
            size: i.size,
            price: i.price,
            quantity: i.quantity,
            gradient: i.gradient,
            image: i.image,
          })),
        }))}
        counts={counts}
        search={search}
        status={status}
        emailsOn={isEmailEnabled()}
        page={page}
        totalPages={Math.ceil(total / pageSize)}
      />
    </div>
  );
}

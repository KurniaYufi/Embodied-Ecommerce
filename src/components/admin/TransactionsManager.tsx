"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { saveTrackingNumber, updateOrderStatus } from "@/app/actions/transactions";
import Drawer from "@/components/Drawer";
import { ChatIcon, ChevronRightIcon, CopyIcon, MailIcon, ReceiptIcon } from "@/components/Icons";
import Pagination from "@/components/Pagination";
import ProductImage from "@/components/ProductImage";
import { useToast } from "@/contexts/ToastContext";
import { ADMIN_STATUSES, adminStatus, formatDateTime } from "@/lib/adminOrders";
import { formatRupiah } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { EmptyState, SearchBox, StatusBadge } from "./ui";

type OrderItem = {
  id: number;
  productName: string;
  size: string | null;
  price: number;
  quantity: number;
  gradient: string;
  image: string | null;
};

type Order = {
  id: number;
  number: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  notes: string | null;
  subtotal: number;
  shippingCost: number;
  shippingCourier: string | null;
  shippingEtd: string | null;
  shippingArea: string | null;
  paymentMethod: string | null;
  status: string;
  paymentProofPath: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: OrderItem[];
};

/** What the shop does next for each status. */
const NEXT_STEP: Record<string, { title: string; text: string; action?: { label: string; status: string; done: string } }> = {
  pending_payment: {
    title: "Waiting for the customer to pay",
    text: "You don't need to do anything yet. The order is cancelled automatically if the customer doesn't pay in time.",
  },
  awaiting_confirmation: {
    title: "Check the payment",
    text: "Look in your bank or QRIS app. Did this exact amount arrive?",
    action: { label: "Confirm payment", status: "paid", done: "Payment confirmed" },
  },
  paid: {
    title: "Pack and ship the order",
    text: "Hand the parcel to the courier, then mark it as shipped.",
    action: { label: "Mark as shipped", status: "shipped", done: "Marked as shipped" },
  },
  shipped: {
    title: "On its way to the customer",
    text: "Mark it as completed once the customer has received it.",
    action: { label: "Mark as completed", status: "completed", done: "Order completed" },
  },
  completed: { title: "All done", text: "This order is finished." },
  cancelled: { title: "This order was cancelled", text: "If the customer did pay, you can still change the status below." },
};

const EMAILED = ["paid", "shipped", "cancelled"];

function OrderDetails({ order, emailsOn, onDone }: { order: Order; emailsOn: boolean; onDone: () => void }) {
  const router = useRouter();
  const { show } = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [manual, setManual] = useState(order.status);
  const [tracking, setTracking] = useState(order.trackingNumber ?? "");

  const total = order.subtotal + order.shippingCost;
  const next = NEXT_STEP[order.status];
  const canCancel = ["pending_payment", "awaiting_confirmation", "paid"].includes(order.status);
  const emailNote = (status: string) =>
    emailsOn && order.customerEmail && EMAILED.includes(status) ? "The customer gets an email about this." : null;

  const run = async (action: () => ReturnType<typeof updateOrderStatus>, done: string) => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await action();
      if (!result.success) {
        setError(result.error);
        return;
      }
      show(done);
      onDone();
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const setStatus = (status: string, done: string) =>
    run(() => updateOrderStatus(order.id, status, status === "shipped" ? tracking : undefined), done);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${order.customerName}\n${order.customerPhone}\n${order.shippingAddress}`);
      show("Address copied");
    } catch {
      show("Couldn't copy. Please select the address instead.");
    }
  };

  return (
    <div className="space-y-8 px-5 py-6 sm:px-6">
      <section className="border border-ink bg-surface p-5">
        <StatusBadge status={order.status} />
        <h3 className="mt-3 text-lg font-medium">{next.title}</h3>
        <p className="mt-1 text-sm text-muted">{next.text}</p>
        {order.status === "awaiting_confirmation" && <p className="mt-3 text-2xl font-medium tabular-nums">{formatRupiah(total)}</p>}

        {cancelling ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-sm font-medium">Cancel this order?</p>
            <p className="mt-1 text-sm text-muted">
              {order.status !== "pending_payment" && "If the customer already paid, send the money back yourself. "}
              The items go back in stock.{" "}
              {emailNote("cancelled")}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={() => setCancelling(false)} disabled={pending} className="btn btn-quiet btn-sm">
                Keep order
              </button>
              <button
                type="button"
                onClick={() => setStatus("cancelled", "Order cancelled")}
                disabled={pending}
                className="btn btn-danger btn-sm"
              >
                {pending ? "Saving…" : "Yes, cancel it"}
              </button>
            </div>
          </div>
        ) : (
          (next.action || canCancel) && (
            <div className="mt-4">
              {(order.status === "paid" || order.status === "shipped") && (
                <div className="mb-4">
                  <label htmlFor="tracking-number" className="label">
                    Tracking number (resi)
                  </label>
                  <div className="flex gap-3">
                    <input
                      id="tracking-number"
                      type="text"
                      autoComplete="off"
                      maxLength={60}
                      value={tracking}
                      onChange={(e) => setTracking(e.target.value)}
                      className="input"
                    />
                    {order.status === "shipped" && (
                      <button
                        type="button"
                        disabled={pending || !tracking.trim() || tracking.trim() === order.trackingNumber}
                        onClick={() => run(() => saveTrackingNumber(order.id, tracking), "Tracking number saved")}
                        className="btn btn-secondary h-11 px-5"
                      >
                        Save
                      </button>
                    )}
                  </div>
                  <p className="field-hint">
                    {order.status === "paid" ? "From the courier's receipt. You can also add it later." : "The customer sees this on their order page."}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {next.action && (
                  <button
                    type="button"
                    onClick={() => setStatus(next.action!.status, next.action!.done)}
                    disabled={pending}
                    className="btn btn-primary w-full sm:w-auto"
                  >
                    {pending ? "Saving…" : next.action.label}
                  </button>
                )}
                {canCancel && (
                  <button type="button" onClick={() => setCancelling(true)} disabled={pending} className="link py-1 text-sm text-danger">
                    Cancel order
                  </button>
                )}
              </div>
              {next.action && emailNote(next.action.status) && <p className="field-hint">{emailNote(next.action.status)}</p>}
            </div>
          )
        )}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
      </section>

      <section>
        <h3 className="text-sm font-medium">Proof of payment</h3>
        {order.paymentMethod && <p className="mt-1 text-sm text-muted">Method: {order.paymentMethod}</p>}
        {order.paymentProofPath ? (
          <a href={order.paymentProofPath} target="_blank" className="mt-3 block w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- customer upload */}
            <img src={order.paymentProofPath} alt="Proof of payment" className="max-h-72 border border-line object-contain" />
            <span className="link mt-2 inline-block text-sm">Open full size</span>
          </a>
        ) : (
          <p className="mt-1 text-sm text-muted">Not uploaded yet.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-medium">Deliver to</h3>
          <button type="button" onClick={copyAddress} className="inline-flex items-center gap-1.5 py-1 text-sm text-muted hover:text-ink">
            <CopyIcon className="h-4 w-4" /> Copy address
          </button>
        </div>
        <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-ink-soft">
          {order.customerName}
          {"\n"}
          {order.customerPhone}
          {"\n"}
          {order.shippingAddress}
        </p>
        {order.shippingCourier && (
          <p className="mt-3 text-sm">
            Send with <strong className="font-medium">{order.shippingCourier}</strong>
            {order.shippingEtd && ` (${order.shippingEtd})`}
          </p>
        )}
        {order.shippingArea && <p className="mt-1 text-[13px] text-muted">Shipping cost was calculated for {order.shippingArea}</p>}
        {order.notes && (
          <p className="alert alert-warning mt-3">
            <strong className="font-medium">Note from the customer:</strong> {order.notes}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`https://wa.me/62${normalizePhone(order.customerPhone)}`} target="_blank" rel="noreferrer" className="btn btn-quiet btn-sm">
            <ChatIcon className="h-4 w-4" /> WhatsApp
          </a>
          {order.customerEmail && (
            <a href={`mailto:${order.customerEmail}?subject=${encodeURIComponent(`Order ${order.number}`)}`} className="btn btn-quiet btn-sm">
              <MailIcon className="h-4 w-4" /> Email
            </a>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-medium">Items</h3>
        <ul className="mt-3 space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <div className="h-16 w-13 shrink-0 overflow-hidden bg-sunken">
                <ProductImage image={item.image} gradient={item.gradient} alt={item.productName} decorative />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{item.productName}</p>
                <p className="text-muted">
                  Size {item.size ?? "One Size"}, quantity {item.quantity}
                </p>
              </div>
              <p className="text-sm tabular-nums">{formatRupiah(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Products</dt>
            <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="tabular-nums">{formatRupiah(order.shippingCost)}</dd>
          </div>
          <div className="flex justify-between text-base font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatRupiah(total)}</dd>
          </div>
        </dl>
      </section>

      <details className="border-t border-line pt-4">
        <summary className="cursor-pointer text-sm text-muted hover:text-ink">Clicked the wrong button? Change the status</summary>
        <div className="mt-3 flex gap-3">
          <select aria-label="Order status" value={manual} onChange={(e) => setManual(e.target.value)} className="input">
            {/* An old order set back to unpaid would be cancelled again straight away. */}
            {ADMIN_STATUSES.filter((s) => s.value !== "pending_payment" || order.status === "pending_payment").map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={pending || manual === order.status}
            onClick={() => setStatus(manual, `Status changed to ${adminStatus(manual).label}`)}
            className="btn btn-secondary h-11 px-5"
          >
            Save
          </button>
        </div>
        {manual !== order.status && emailNote(manual) && <p className="field-hint">{emailNote(manual)}</p>}
      </details>
    </div>
  );
}

export default function TransactionsManager({
  orders,
  counts,
  search,
  status,
  page,
  totalPages,
  emailsOn,
}: {
  orders: Order[];
  counts: Record<string, number>;
  search: string;
  status: string;
  page: number;
  totalPages: number;
  emailsOn: boolean;
}) {
  const pathname = usePathname();
  // Links from emails and the home page search for one order number: open that order directly.
  const linked = orders.length === 1 && orders[0].number === search ? orders[0] : null;
  const [viewing, setViewing] = useState<Order | null>(linked);
  const [open, setOpen] = useState(!!linked);

  const href = (next: { status?: string; page?: number }) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (next.status) params.set("status", next.status);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };

  const tabs = [
    { value: "", tab: "All", count: Object.values(counts).reduce((sum, count) => sum + count, 0) },
    ...ADMIN_STATUSES.map((s) => ({ value: s.value as string, tab: s.tab as string, count: counts[s.value] ?? 0 })),
  ];

  return (
    <div className="mt-6">
      <SearchBox label="Search name or order number" initial={search} />

      <nav aria-label="Filter orders" className="-mx-5 mt-5 overflow-x-auto border-b [scrollbar-width:none] border-line px-5 sm:mx-0 sm:px-0">
        <ul className="flex gap-6">
          {tabs.map((tab) => {
            const active = tab.value === status;
            const urgent = tab.count > 0 && (tab.value === "awaiting_confirmation" || tab.value === "paid");
            return (
              <li key={tab.value}>
                <Link
                  href={href({ status: tab.value })}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-1.5 border-b-2 py-3 text-sm whitespace-nowrap ${
                    active ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {tab.tab}
                  <span className={`rounded-full px-1.5 text-xs tabular-nums ${urgent ? "bg-warning-soft text-warning" : "bg-sunken text-muted"}`}>
                    {tab.count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-5">
        {orders.length === 0 ? (
          <EmptyState icon={<ReceiptIcon className="h-8 w-8" />} title={search ? "No orders found" : "No orders here"}>
            {search ? "Check the spelling, or search for another name or order number." : "Orders will appear here when there are any."}
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {orders.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => {
                    setViewing(order);
                    setOpen(true);
                  }}
                  className="flex w-full items-center gap-4 px-4 py-4 text-left hover:bg-sunken/50 sm:px-5"
                >
                  <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_10rem_7.5rem]">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{order.customerName}</span>
                      <span className="block truncate text-[13px] text-muted">{order.number}</span>
                    </span>
                    <span className="order-3 min-w-0 text-[13px] text-muted md:order-none">
                      <span className="block truncate">
                        {order.items[0]?.productName}
                        {order.items.length > 1 && ` + ${order.items.length - 1} more`}
                      </span>
                      <span className="block">{formatDateTime(order.createdAt)}</span>
                    </span>
                    <span className="order-4 justify-self-end md:order-none md:justify-self-start">
                      <StatusBadge status={order.status} />
                    </span>
                    <span className="order-2 text-right text-sm font-medium tabular-nums md:order-none">
                      {formatRupiah(order.subtotal + order.shippingCost)}
                    </span>
                  </span>
                  <ChevronRightIcon className="hidden h-4 w-4 shrink-0 text-muted sm:block" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={totalPages} hrefFor={(p) => href({ status, page: p })} />
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title={viewing?.number ?? "Order"} widthClass="w-full max-w-lg">
        {viewing && (
          <OrderDetails key={`${viewing.id}-${viewing.status}`} order={viewing} emailsOn={emailsOn} onDone={() => setOpen(false)} />
        )}
      </Drawer>
    </div>
  );
}

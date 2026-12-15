/** Order statuses as the shop sees them: each label says what is going on or what to do. */
export const ADMIN_STATUSES = [
  { value: "awaiting_confirmation", label: "Payment to confirm", tab: "To confirm", badge: "badge-warning" },
  { value: "paid", label: "Ready to ship", tab: "To ship", badge: "badge-info" },
  { value: "pending_payment", label: "Waiting for payment", tab: "Unpaid", badge: "badge-neutral" },
  { value: "shipped", label: "On the way", tab: "On the way", badge: "badge-info" },
  { value: "completed", label: "Completed", tab: "Completed", badge: "badge-success" },
  { value: "cancelled", label: "Cancelled", tab: "Cancelled", badge: "badge-danger" },
] as const;

export type AdminStatus = (typeof ADMIN_STATUSES)[number]["value"];

export const isAdminStatus = (value: string): value is AdminStatus => ADMIN_STATUSES.some((status) => status.value === value);

export const adminStatus = (value: string) => ADMIN_STATUSES.find((status) => status.value === value) ?? ADMIN_STATUSES[0];

/** "15 Dec 2026, 18:01" in the shop's time zone, the same on the server and in the browser. */
export function formatDateTime(value: Date | string): string {
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

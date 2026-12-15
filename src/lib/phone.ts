/** Reduces an Indonesian number to its bare digits, so "+62 812-345", "0812345" and "812345" all match. */
export function normalizePhone(value: string): string {
  return value.replace(/\D/g, "").replace(/^(?:62)?0?/, "");
}

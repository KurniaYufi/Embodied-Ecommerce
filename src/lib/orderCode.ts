import crypto from "crypto";

/** No 0/O or 1/I: customers type order numbers by hand on the Track Order page. */
const ORDER_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function randomFrom(chars: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[crypto.randomInt(chars.length)];
  }
  return out;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}`;
  return `ORD-${ymd}-${randomFrom(ORDER_CHARS, 6)}`;
}

export function generateAccessToken(): string {
  return randomFrom(ALNUM, 40);
}

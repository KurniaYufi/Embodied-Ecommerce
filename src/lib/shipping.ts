import type { Prisma, ShippingSetting } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { RajaOngkirUnavailable, fetchAreas, fetchRates, hasRajaOngkirKey } from "@/lib/rajaongkir";
import {
  COURIERS,
  PROVINCES,
  isPostalCode,
  parseArea,
  type ShippingArea,
  type ShippingChoice,
  type ShippingMode,
  type ShippingOption,
} from "@/lib/shippingOptions";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const AREA_SEARCH_TTL = 30 * 24 * HOUR_MS;
const RATES_TTL = 12 * HOUR_MS;
/** After a failure, stop asking RajaOngkir for a while so checkout stays fast. */
const OUTAGE_TTL = 10 * MINUTE_MS;
/** Someone who was shown a fallback rate gets this long to finish, even if RajaOngkir is back. */
const FALLBACK_GRACE = 60 * MINUTE_MS;
const OUTAGE_KEY = "outage";

async function readCache<T>(key: string, maxAge = Infinity): Promise<T | null> {
  const row = await prisma.shippingCache.findUnique({ where: { key } });
  return row && Date.now() - row.createdAt.getTime() < maxAge ? (row.data as T) : null;
}

async function writeCache(key: string, data: Prisma.InputJsonValue): Promise<void> {
  const fresh = { data, createdAt: new Date() };
  await prisma.shippingCache.upsert({ where: { key }, update: fresh, create: { key, ...fresh } });
}

/** Runs a RajaOngkir call. Returns null, and remembers the outage, when the service can't answer. */
async function attempt<T>(call: () => Promise<T>): Promise<T | null> {
  try {
    return await call();
  } catch (error) {
    if (!(error instanceof RajaOngkirUnavailable)) throw error;
    console.error("Courier rates unavailable, using the shop's own rates:", error.message);
    await writeCache(OUTAGE_KEY, true);
    return null;
  }
}

export function getShippingSettings(): Promise<ShippingSetting | null> {
  return prisma.shippingSetting.findUnique({ where: { id: 1 } });
}

function canUseLiveRates(settings: ShippingSetting): settings is ShippingSetting & { originId: number } {
  return hasRajaOngkirKey() && settings.originId !== null && settings.couriers.length > 0;
}

export async function getShippingMode(settings: ShippingSetting | null): Promise<ShippingMode> {
  if (!settings?.enabled) return "off";
  if (!canUseLiveRates(settings)) return "fallback";
  return (await readCache(OUTAGE_KEY, OUTAGE_TTL)) ? "fallback" : "live";
}

export function getFallbackRates(settings: ShippingSetting): Record<string, number> {
  const own = settings.fallbackRates as Record<string, number>;
  return Object.fromEntries(PROVINCES.map((province) => [province, own[province] ?? settings.fallbackRate]));
}

/** Null means RajaOngkir is unavailable. */
export async function searchAreas(input: string): Promise<ShippingArea[] | null> {
  const query = input.trim().toLowerCase().replace(/\s+/g, " ");
  const key = `areas:${query}`;
  const cached = await readCache<ShippingArea[]>(key, AREA_SEARCH_TTL);
  if (cached) return cached;

  const areas = await attempt(() => fetchAreas(query));
  if (areas === null) return null;
  await writeCache(key, areas);
  // Remembered one by one, so an order can store the area's real name instead of one sent by the browser.
  await prisma.shippingCache.createMany({
    data: areas.map((area) => ({ key: `area:${area.id}`, data: area.label })),
    skipDuplicates: true,
  });
  return areas;
}

export function getAreaLabel(areaId: number): Promise<string | null> {
  return readCache<string>(`area:${areaId}`);
}

export async function getOrderWeight(settings: ShippingSetting, items: { id: number; qty: number }[]): Promise<number> {
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.id) } },
    select: { id: true, weight: true },
  });
  const weights = new Map(products.map((p) => [p.id, p.weight ?? settings.defaultWeight]));
  return items.reduce((sum, item) => sum + (weights.get(item.id) ?? 0) * item.qty, 0);
}

/** Null means RajaOngkir is unavailable. An empty list means no courier serves the area. */
export async function getRates(settings: ShippingSetting, areaId: number, weight: number): Promise<ShippingOption[] | null> {
  if (!canUseLiveRates(settings)) return null;
  const { originId, couriers } = settings;
  const key = `rates:${originId}:${areaId}:${weight}:${[...couriers].sort().join(",")}`;
  const cached = await readCache<ShippingOption[]>(key, RATES_TTL);
  if (cached) return cached;

  const rates = await attempt(() => fetchRates({ originId, areaId, weight, couriers }));
  if (rates !== null) await writeCache(key, rates);
  return rates;
}

type OrderShipping = {
  shippingCost: number;
  shippingCourier: string | null;
  shippingEtd: string | null;
  shippingArea: string | null;
};
export type ResolvedShipping = { ok: true; data: OrderShipping } | { ok: false; error: string; useFallback?: boolean };

/** Works out what an order is charged for shipping. The price sent by the browser is never trusted. */
export async function resolveShipping(
  choice: ShippingChoice | null,
  items: { id: number; qty: number }[],
  address: { province: string; postalCode: string },
): Promise<ResolvedShipping> {
  const settings = await getShippingSettings();
  if (!settings?.enabled) {
    return { ok: true, data: { shippingCost: 0, shippingCourier: null, shippingEtd: null, shippingArea: null } };
  }
  if (!choice) return { ok: false, error: "Please choose a delivery option." };

  const changed = { ok: false as const, error: "The shipping cost has changed. Please check the new total and try again." };

  if (choice.type === "fallback") {
    const allowed = !canUseLiveRates(settings) || (await readCache(OUTAGE_KEY, FALLBACK_GRACE));
    const cost = getFallbackRates(settings)[choice.province];
    if (!allowed || cost === undefined || choice.province !== address.province) return { ok: false, error: "Please refresh the page and choose a delivery option again." };
    if (cost !== choice.cost) return changed;
    return {
      ok: true,
      data: { shippingCost: cost, shippingCourier: "Standard delivery", shippingEtd: null, shippingArea: choice.province },
    };
  }

  const [label, weight] = await Promise.all([getAreaLabel(choice.areaId), getOrderWeight(settings, items)]);
  // The rate must belong to the address the order is sent to.
  const area = label ? parseArea(label) : null;
  if (!area || (isPostalCode(area.postalCode) && area.postalCode !== address.postalCode)) {
    return { ok: false, error: "Please check your postal code and choose a delivery option again." };
  }
  const rates = await getRates(settings, choice.areaId, weight);
  if (rates === null) {
    return { ok: false, error: "Courier rates are unavailable right now. Please choose your province instead.", useFallback: true };
  }
  const option = rates.find((rate) => rate.id === choice.optionId);
  if (!option || option.cost !== choice.cost) return changed;
  return {
    ok: true,
    data: { shippingCost: option.cost, shippingCourier: option.courier, shippingEtd: option.etd, shippingArea: `${area.district}, ${area.city}, ${area.postalCode}` },
  };
}

export const COURIER_CODES = COURIERS.map((courier) => courier.code);

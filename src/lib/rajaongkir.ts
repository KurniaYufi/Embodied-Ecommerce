import { z } from "zod";
import type { ShippingArea, ShippingOption } from "@/lib/shippingOptions";

const BASE_URL = process.env.RAJAONGKIR_BASE_URL || "https://rajaongkir.komerce.id/api/v1";
const TIMEOUT_MS = 8000;

/** RajaOngkir could not answer: network, quota or key problem. Not the same as "no results". */
export class RajaOngkirUnavailable extends Error {}

export function hasRajaOngkirKey(): boolean {
  return Boolean(process.env.RAJAONGKIR_API_KEY);
}

/** Returns the response's data, or null when RajaOngkir has nothing for this request. */
async function request(path: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/${path}`, {
      ...init,
      headers: { ...init?.headers, key: process.env.RAJAONGKIR_API_KEY ?? "" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    throw new RajaOngkirUnavailable("RajaOngkir did not respond", { cause: error });
  }
  // Per the docs: 404 = area not found, 400 = no courier serves the route.
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new RajaOngkirUnavailable(`RajaOngkir answered ${response.status}`);
  const body = await response.json().catch(() => null);
  if (!body) throw new RajaOngkirUnavailable("RajaOngkir sent an unreadable answer");
  return body.data ?? null;
}

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new RajaOngkirUnavailable("RajaOngkir changed its response format");
  return parsed.data;
}

const areasSchema = z.array(z.object({ id: z.coerce.number().int(), label: z.string() }));

export async function fetchAreas(search: string): Promise<ShippingArea[]> {
  const data = await request(`destination/domestic-destination?${new URLSearchParams({ search, limit: "30", offset: "0" })}`);
  return data === null ? [] : parse(areasSchema, data);
}

const ratesSchema = z.array(
  z.object({
    name: z.string(),
    code: z.string(),
    service: z.string(),
    description: z.string().nullish(),
    cost: z.coerce.number().int(),
    etd: z.string().nullish(),
  }),
);

/** Trucking, cargo and same-day air freight cost far more than a parcel of clothes needs. */
function isFreight(rate: { service: string; description?: string | null }): boolean {
  return /^(JTR|SPS)/i.test(rate.service) || /truck|kargo|cargo/i.test(rate.description ?? "");
}

/** "2-3 day" or "2-3 HARI" becomes "2-3 days"; empty and zero values are dropped. */
function formatEtd(etd: string | null | undefined): string | null {
  const days = etd?.match(/\d+(?:\s*-\s*\d+)?/)?.[0].replace(/\s/g, "");
  if (!days || days === "0" || /hour|jam/i.test(etd!)) return null;
  return days === "1" || days === "1-1" ? "1 day" : `${days} days`;
}

export async function fetchRates(input: { originId: number; areaId: number; weight: number; couriers: string[] }): Promise<ShippingOption[]> {
  const data = await request("calculate/domestic-cost", {
    method: "POST",
    body: new URLSearchParams({
      origin: String(input.originId),
      destination: String(input.areaId),
      weight: String(input.weight),
      courier: input.couriers.join(":"),
      price: "lowest",
    }),
  });
  if (data === null) return [];
  return parse(ratesSchema, data)
    .filter((rate) => rate.cost > 0 && !isFreight(rate))
    .map((rate) => ({
      id: `${rate.code}:${rate.service}`,
      courier: `${rate.code.length <= 4 ? rate.code.toUpperCase() : rate.name} ${rate.service}`.trim(),
      etd: formatEtd(rate.etd),
      cost: rate.cost,
    }))
    .sort((a, b) => a.cost - b.cost);
}

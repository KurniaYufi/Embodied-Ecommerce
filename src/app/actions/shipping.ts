"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { FORBIDDEN, isAdmin } from "@/lib/authz";
import { MAX_QTY_PER_LINE } from "@/lib/cart";
import { hasRajaOngkirKey } from "@/lib/rajaongkir";
import { COURIER_CODES, getAreaLabel, getOrderWeight, getRates, getShippingMode, getShippingSettings, searchAreas } from "@/lib/shipping";
import { PROVINCES, type ShippingArea, type ShippingOption } from "@/lib/shippingOptions";

const searchSchema = z.string().trim().min(3).max(60);

export type AreaSearchResult = { status: "ok"; areas: ShippingArea[] } | { status: "unavailable" };

export async function searchShippingAreas(query: unknown): Promise<AreaSearchResult> {
  const parsed = searchSchema.safeParse(query);
  if (!parsed.success) return { status: "ok", areas: [] };
  if ((await getShippingMode(await getShippingSettings())) !== "live") return { status: "unavailable" };

  const areas = await searchAreas(parsed.data);
  return areas ? { status: "ok", areas } : { status: "unavailable" };
}

const quoteSchema = z.object({
  areaId: z.number().int().positive(),
  items: z
    .array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(MAX_QTY_PER_LINE) }))
    .min(1)
    .max(50),
});

export type QuoteResult = { status: "ok"; options: ShippingOption[] } | { status: "unavailable" };

export async function getShippingOptions(input: unknown): Promise<QuoteResult> {
  const parsed = quoteSchema.safeParse(input);
  const settings = await getShippingSettings();
  if (!parsed.success || !settings || (await getShippingMode(settings)) !== "live") return { status: "unavailable" };
  // Only areas that came from a search, so made-up ids can't use up the daily quota.
  if (!(await getAreaLabel(parsed.data.areaId))) return { status: "ok", options: [] };

  const weight = await getOrderWeight(settings, parsed.data.items);
  const options = await getRates(settings, parsed.data.areaId, weight);
  return options ? { status: "ok", options } : { status: "unavailable" };
}

export type ActionResult = { success: true } | { success: false; error: string };

export async function searchOrigins(query: unknown): Promise<{ success: true; areas: ShippingArea[] } | { success: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  if (!hasRajaOngkirKey()) return { success: false, error: "Add RAJAONGKIR_API_KEY to the environment variables first." };
  const parsed = searchSchema.safeParse(query);
  if (!parsed.success) return { success: false, error: "Type at least 3 letters." };
  const areas = await searchAreas(parsed.data);
  if (!areas) return { success: false, error: "RajaOngkir didn't answer. Check the API key and today's quota, then try again." };
  return { success: true, areas };
}

const rate = z.number().int().min(0).max(10_000_000);
const settingsSchema = z.object({
  enabled: z.boolean(),
  originId: z.number().int().positive().nullable(),
  couriers: z.array(z.enum(COURIER_CODES as [string, ...string[]])),
  defaultWeight: z.number().int().min(1, "Default weight must be at least 1 gram.").max(50_000),
  fallbackRate: rate,
  fallbackRates: z.record(z.string(), rate),
});

export async function saveShippingSettings(input: unknown): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { success: false, error: issue.path[0] === "defaultWeight" ? issue.message : "Please fill in the weight and rates with whole numbers." };
  }

  const { originId, fallbackRates, ...rest } = parsed.data;
  const originLabel = originId ? await getAreaLabel(originId) : null;
  if (originId && !originLabel) return { success: false, error: "Please search for the origin again." };

  const data = {
    ...rest,
    originId,
    originLabel,
    fallbackRates: Object.fromEntries(Object.entries(fallbackRates).filter(([province]) => PROVINCES.includes(province))),
  };
  await prisma.shippingSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  // Try live rates again straight away, for example after fixing the API key.
  await prisma.shippingCache.deleteMany({ where: { key: "outage" } });

  revalidatePath("/seller/shipping");
  return { success: true };
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveShippingSettings, searchOrigins } from "@/app/actions/shipping";
import { COURIERS, PROVINCES, type ShippingArea, type ShippingMode } from "@/lib/shippingOptions";

type Settings = {
  enabled: boolean;
  origin: ShippingArea | null;
  couriers: string[];
  defaultWeight: number;
  fallbackRate: number;
  fallbackRates: Record<string, number>;
};

const INPUT = "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none";
const LABEL = "text-[11px] uppercase tracking-wider text-neutral-700";

const MODE_TEXT: Record<ShippingMode, string> = {
  off: "Off. Customers are not charged for shipping.",
  live: "On. Customers choose a courier and pay its current rate.",
  fallback: "On, using your own rates per province. Courier rates are not set up yet or RajaOngkir is not answering.",
};

export default function ShippingSettingsForm({
  mode,
  hasApiKey,
  initial,
}: {
  mode: ShippingMode;
  hasApiKey: boolean;
  initial: Settings | null;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [origin, setOrigin] = useState<ShippingArea | null>(initial?.origin ?? null);
  const [couriers, setCouriers] = useState<string[]>(initial?.couriers ?? []);
  const [defaultWeight, setDefaultWeight] = useState(initial ? String(initial.defaultWeight) : "");
  const [fallbackRate, setFallbackRate] = useState(initial ? String(initial.fallbackRate) : "");
  const [provinceRates, setProvinceRates] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initial?.fallbackRates ?? {}).map(([province, cost]) => [province, String(cost)])),
  );
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState<ShippingArea[] | null>(null);
  const [originError, setOriginError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const search = async () => {
    if (searching) return;
    setSearching(true);
    setOriginError(null);
    setAreas(null);
    try {
      const found = await searchOrigins(query);
      if (!found.success) setOriginError(found.error);
      else if (found.areas.length === 0) setOriginError("No area found. Try the district (kecamatan) or postal code.");
      else setAreas(found.areas);
    } catch {
      setOriginError("Something went wrong. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setResult(null);
    try {
      const saved = await saveShippingSettings({
        enabled,
        originId: origin?.id ?? null,
        couriers,
        defaultWeight: Number(defaultWeight),
        fallbackRate: Number(fallbackRate),
        fallbackRates: Object.fromEntries(
          Object.entries(provinceRates)
            .filter(([, cost]) => cost.trim() !== "")
            .map(([province, cost]) => [province, Number(cost)]),
        ),
      });
      setResult(saved.success ? { ok: true, text: "Saved." } : { ok: false, text: saved.error });
      if (saved.success) router.refresh();
    } catch {
      setResult({ ok: false, text: "Something went wrong. Please try again." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-6 max-w-3xl space-y-8">
      <p className="border border-neutral-200 bg-white px-4 py-3 text-sm">{MODE_TEXT[mode]}</p>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Charge shipping at checkout
      </label>

      <section className="space-y-4">
        <h2 className="font-serif text-xl">Your own rates</h2>
        <p className="text-sm text-neutral-600">
          Used when courier rates are not set up or not available, so customers can always check out. This rate is per order.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fallback-rate" className={LABEL}>
              Standard rate (Rp)
            </label>
            <input
              id="fallback-rate"
              type="number"
              required
              min={0}
              value={fallbackRate}
              onChange={(e) => setFallbackRate(e.target.value)}
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="default-weight" className={LABEL}>
              Default packed weight per item (gram)
            </label>
            <input
              id="default-weight"
              type="number"
              required
              min={1}
              max={50000}
              value={defaultWeight}
              onChange={(e) => setDefaultWeight(e.target.value)}
              className={INPUT}
            />
            <p className="mt-1 text-xs text-neutral-500">For products without their own weight on the Products page.</p>
          </div>
        </div>
        <details className="border border-neutral-200 bg-white px-4 py-3">
          <summary className="cursor-pointer text-sm">Rates per province (optional, empty = standard rate)</summary>
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {PROVINCES.map((province) => (
              <label key={province} className="flex items-center justify-between gap-3 text-sm">
                {province}
                <input
                  type="number"
                  min={0}
                  placeholder={fallbackRate || "Standard"}
                  value={provinceRates[province] ?? ""}
                  onChange={(e) => setProvinceRates((rates) => ({ ...rates, [province]: e.target.value }))}
                  className="w-28 border border-neutral-300 px-2 py-1 text-sm focus:border-neutral-900 focus:outline-none"
                />
              </label>
            ))}
          </div>
        </details>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-xl">Courier rates (RajaOngkir)</h2>
        {!hasApiKey && (
          <p className="border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No API key yet. Add RAJAONGKIR_API_KEY to the environment variables, then restart or redeploy the website.
          </p>
        )}
        <div>
          <p className={LABEL}>Ship from</p>
          {origin ? (
            <p className="mt-1 flex items-start justify-between gap-4 border border-neutral-200 bg-white px-3 py-2 text-sm">
              {origin.label}
              <button type="button" onClick={() => setOrigin(null)} className="shrink-0 underline underline-offset-4">
                Change
              </button>
            </p>
          ) : (
            <>
              <div className="mt-1 flex gap-2">
                <input
                  aria-label="Search origin district or postal code"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    search();
                  }}
                  placeholder="District (kecamatan) or postal code"
                  disabled={!hasApiKey}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100"
                />
                <button
                  type="button"
                  onClick={search}
                  disabled={!hasApiKey || searching}
                  className="shrink-0 border border-neutral-900 px-4 py-2 text-[11px] tracking-wider uppercase disabled:opacity-40"
                >
                  {searching ? "Searching…" : "Search"}
                </button>
              </div>
              {originError && <p className="mt-2 text-xs text-rose-600">{originError}</p>}
              {areas && (
                <ul className="mt-2 max-h-60 divide-y divide-neutral-200 overflow-y-auto border border-neutral-300 bg-white">
                  {areas.map((area) => (
                    <li key={area.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOrigin(area);
                          setAreas(null);
                        }}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-neutral-100"
                      >
                        {area.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <fieldset>
          <legend className={LABEL}>Couriers</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {COURIERS.map((courier) => (
              <label key={courier.code} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={couriers.includes(courier.code)}
                  onChange={(e) =>
                    setCouriers((list) => (e.target.checked ? [...list, courier.code] : list.filter((code) => code !== courier.code)))
                  }
                />
                {courier.name}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {result && (
        <p role="status" className={`text-sm ${result.ok ? "text-green-700" : "text-rose-600"}`}>
          {result.text}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="bg-neutral-900 px-6 py-2.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveShippingSettings, searchOrigins } from "@/app/actions/shipping";
import { useToast } from "@/contexts/ToastContext";
import NumberField from "./NumberField";
import { Switch } from "./ui";
import { COURIERS, PROVINCES, type ShippingArea, type ShippingMode } from "@/lib/shippingOptions";

type Settings = {
  enabled: boolean;
  origin: ShippingArea | null;
  couriers: string[];
  defaultWeight: number;
  fallbackRate: number;
  fallbackRates: Record<string, number>;
};

const MODE: Record<ShippingMode, { tone: string; text: string }> = {
  off: { tone: "alert-warning", text: "Shipping is off. Customers don't pay for delivery." },
  live: { tone: "alert-success", text: "Shipping is on. Customers choose a courier and pay its current price." },
  fallback: {
    tone: "alert-warning",
    text: "Shipping is on with your own prices. Courier prices are not set up yet, or the courier service is not answering right now.",
  },
};

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-base font-medium">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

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
  const { show } = useToast();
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
  const [error, setError] = useState<string | null>(null);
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
    setError(null);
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
      if (!saved.success) {
        setError(saved.error);
        return;
      }
      show("Shipping settings saved");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-6 max-w-3xl space-y-5">
      <p className={`alert ${MODE[mode].tone}`}>{MODE[mode].text}</p>

      <section className="card flex items-center justify-between gap-5 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-medium">Charge for shipping</h2>
          <p className="mt-1 text-sm text-muted">Adds the delivery cost to the customer&apos;s total at checkout.</p>
        </div>
        <Switch checked={enabled} onChange={setEnabled} label="Charge for shipping" />
      </section>

      <Card title="Courier prices" text="Prices come straight from the couriers, based on the customer's address and the parcel's weight.">
        {!hasApiKey && (
          <p className="alert alert-warning">
            Not connected yet. Ask your website developer to add the RajaOngkir key (RAJAONGKIR_API_KEY).
          </p>
        )}
        <div>
          <p className="label">Where do you send parcels from?</p>
          {origin ? (
            <p className="flex items-start justify-between gap-4 border border-line bg-paper px-3.5 py-2.5 text-sm">
              {origin.label}
              <button type="button" onClick={() => setOrigin(null)} className="link shrink-0">
                Change
              </button>
            </p>
          ) : (
            <>
              <div className="flex gap-2">
                <input
                  aria-label="District or postal code you send from"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    search();
                  }}
                  placeholder="District (kecamatan) or postal code"
                  disabled={!hasApiKey}
                  className="input"
                />
                <button type="button" onClick={search} disabled={!hasApiKey || searching} className="btn btn-secondary h-11 px-5">
                  {searching ? "Searching…" : "Search"}
                </button>
              </div>
              {originError && (
                <p role="alert" className="field-error">
                  {originError}
                </p>
              )}
              {areas && (
                <ul aria-label="Choose your area" className="mt-2 max-h-60 divide-y divide-line overflow-y-auto border border-line-strong bg-surface">
                  {areas.map((area) => (
                    <li key={area.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOrigin(area);
                          setAreas(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-sm hover:bg-sunken"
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
          <legend className="label">Which couriers do you use?</legend>
          <div className="flex flex-wrap gap-2">
            {COURIERS.map((courier) => (
              <label
                key={courier.code}
                className="cursor-pointer border border-line-strong bg-surface px-4 py-2.5 text-sm select-none hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="checkbox"
                  className="sr-only"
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
        <div className="sm:max-w-xs">
          <label htmlFor="default-weight" className="label">
            Standard weight of one packed item
          </label>
          <NumberField id="default-weight" required suffix="gram" maxDigits={5} value={defaultWeight} onValueChange={setDefaultWeight} />
          <p className="field-hint">Used for products that don&apos;t have their own weight.</p>
        </div>
      </Card>

      <Card title="Backup price" text="Used per order when courier prices are not available, so customers can always check out.">
        <div className="sm:max-w-xs">
          <label htmlFor="fallback-rate" className="label">
            Price for all provinces
          </label>
          <NumberField id="fallback-rate" required prefix="Rp" maxDigits={7} value={fallbackRate} onValueChange={setFallbackRate} />
        </div>
        <details className="border-t border-line pt-4">
          <summary className="cursor-pointer text-sm">Set a different price per province (optional)</summary>
          <p className="field-hint">Leave a province empty to use the price above.</p>
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {PROVINCES.map((province) => (
              <label key={province} className="flex items-center justify-between gap-3 text-sm">
                {province}
                <NumberField
                  prefix="Rp"
                  maxDigits={7}
                  placeholder="Same"
                  value={provinceRates[province] ?? ""}
                  onValueChange={(digits) => setProvinceRates((rates) => ({ ...rates, [province]: digits }))}
                  wrapperClassName="w-36 shrink-0"
                />
              </label>
            ))}
          </div>
        </details>
      </Card>

      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper px-5 py-4 sm:mx-0 sm:px-0">
        <button type="submit" disabled={pending} className="btn btn-primary w-full sm:w-auto">
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

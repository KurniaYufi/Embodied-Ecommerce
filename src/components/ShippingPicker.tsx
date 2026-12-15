"use client";

import { useState } from "react";
import Link from "next/link";
import { searchShippingAreas } from "@/app/actions/shipping";
import { formatRupiah } from "@/lib/format";
import type { ShippingArea } from "@/lib/shippingOptions";
import type { Shipping } from "./useShipping";

const MIN_SEARCH = 3;

type Props = { shipping: Shipping; onChange: () => void };

export default function ShippingPicker({ shipping, error, onChange }: Props & { error?: string }) {
  return (
    <section aria-labelledby="delivery-heading" className="mt-10 border-t border-line pt-8">
      <h2 id="delivery-heading" className="display text-3xl">
        Delivery
      </h2>
      <div className="mt-5">
        {shipping.mode === "fallback" ? (
          <ProvinceSelect shipping={shipping} onChange={onChange} invalid={!!error} />
        ) : shipping.area ? (
          <RateList shipping={shipping} onChange={onChange} />
        ) : (
          <AreaSearch shipping={shipping} onChange={onChange} />
        )}
      </div>
      {error && (
        <p id="checkout-shipping-error" className="field-error">
          {error}
        </p>
      )}
    </section>
  );
}

function ProvinceSelect({ shipping, onChange, invalid }: Props & { invalid: boolean }) {
  return (
    <>
      <label htmlFor="checkout-shipping" className="label">
        Province
      </label>
      <select
        id="checkout-shipping"
        value={shipping.province}
        onChange={(e) => {
          shipping.setProvince(e.target.value);
          onChange();
        }}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "checkout-shipping-error" : undefined}
        className="input"
      >
        <option value="">Choose your province</option>
        {Object.keys(shipping.fallbackRates).map((province) => (
          <option key={province}>{province}</option>
        ))}
      </select>
      {shipping.province && (
        <p className="mt-4 flex justify-between border border-line-strong bg-surface px-4 py-3 text-sm">
          <span>Standard delivery</span>
          <span className="tabular-nums">{formatRupiah(shipping.fallbackRates[shipping.province])}</span>
        </p>
      )}
    </>
  );
}

function AreaSearch({ shipping, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState<ShippingArea[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  // Searches on request instead of on every key press, because the courier service limits requests per day.
  const search = async () => {
    if (searching) return;
    setAreas(null);
    if (query.trim().length < MIN_SEARCH) {
      setMessage("Type at least 3 letters or your postal code.");
      return;
    }
    setMessage(null);
    setSearching(true);
    try {
      const result = await searchShippingAreas(query);
      if (result.status === "unavailable") {
        shipping.switchToFallback();
        return;
      }
      setAreas(result.areas);
      if (result.areas.length === 0) setMessage("We couldn't find that area. Try your district (kecamatan) or postal code.");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <label htmlFor="checkout-shipping" className="label">
        District or postal code
      </label>
      <div className="flex gap-2">
        <input
          id="checkout-shipping"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Enter searches here instead of placing the order.
            e.preventDefault();
            search();
          }}
          maxLength={60}
          autoComplete="off"
          placeholder="e.g. Kebayoran Baru or 12110"
          className="input min-w-0 flex-1"
        />
        <button type="button" onClick={search} disabled={searching} className="btn btn-secondary shrink-0">
          {searching ? "Searching…" : "Search"}
        </button>
      </div>
      <p role="status" className="field-hint">
        {message ?? "Search for your area to see the couriers and prices."}
      </p>
      {areas && areas.length > 0 && (
        <ul aria-label="Matching areas" className="mt-3 max-h-72 divide-y divide-line overflow-y-auto border border-line-strong bg-surface">
          {areas.map((area) => (
            <li key={area.id}>
              <button
                type="button"
                onClick={() => {
                  shipping.setArea(area);
                  onChange();
                }}
                className="w-full px-4 py-3 text-left text-sm hover:bg-sunken"
              >
                {area.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function RateList({ shipping, onChange }: Props) {
  const { area, options, failed } = shipping;
  return (
    <>
      <div className="flex items-start justify-between gap-4 text-sm">
        <p>
          <span className="block text-muted">Deliver to</span>
          {area!.label}
        </p>
        <button type="button" onClick={() => shipping.setArea(null)} className="link shrink-0 text-ink">
          Change
        </button>
      </div>

      {options === null ? (
        <div role="status" className="mt-4 space-y-2">
          <span className="sr-only">Loading delivery options</span>
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
        </div>
      ) : failed ? (
        <p role="alert" className="alert alert-warning mt-4">
          We couldn&apos;t load the delivery options.{" "}
          <button type="button" onClick={shipping.refresh} className="underline underline-offset-2">
            Try again
          </button>
        </p>
      ) : options.length === 0 ? (
        <p role="alert" className="alert alert-warning mt-4">
          No courier is available for this area. Please choose another area or{" "}
          <Link href="/contact" className="underline underline-offset-2">
            contact us
          </Link>
          .
        </p>
      ) : (
        <fieldset className="mt-4">
          <legend className="sr-only">Courier</legend>
          <div className="divide-y divide-line border border-line-strong bg-surface">
            {options.map((option) => (
              <label key={option.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm hover:bg-sunken">
                <input
                  type="radio"
                  name="shippingOption"
                  checked={option.id === shipping.selectedId}
                  onChange={() => {
                    shipping.setOptionId(option.id);
                    onChange();
                  }}
                  className="accent-ink"
                />
                <span className="flex-1">
                  {option.courier}
                  {option.etd && <span className="block text-[13px] text-muted">Estimated {option.etd}</span>}
                </span>
                <span className="tabular-nums">{formatRupiah(option.cost)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}

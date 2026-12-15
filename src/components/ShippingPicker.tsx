"use client";

import { useState } from "react";
import Link from "next/link";
import { searchShippingAreas } from "@/app/actions/shipping";
import { formatRupiah } from "@/lib/format";
import { parseArea, type ShippingArea } from "@/lib/shippingOptions";
import type { Shipping } from "./useShipping";

const MIN_SEARCH = 3;

type Props = {
  shipping: Shipping;
  postalCode: string;
  error?: string;
  /** The customer picked an area, so the address can take over its names. */
  onPickArea: (area: ShippingArea) => void;
  onPickOption: () => void;
};

export default function ShippingPicker({ shipping, postalCode, error, onPickArea, onPickOption }: Props) {
  return (
    <section id="checkout-shipping" tabIndex={-1} aria-labelledby="delivery-heading" className="scroll-mt-8 outline-none!">
      <h2 id="delivery-heading" className="display text-2xl">
        Shipping method
      </h2>
      <div className="mt-5">
        <Content shipping={shipping} postalCode={postalCode} onPickArea={onPickArea} onPickOption={onPickOption} />
      </div>
      {error && <p className="field-error">{error}</p>}
    </section>
  );
}

function Placeholder({ children }: { children: React.ReactNode }) {
  return <p className="border border-line bg-sunken/60 px-4 py-4 text-sm text-ink-soft">{children}</p>;
}

function Loading() {
  return (
    <div role="status" className="space-y-2">
      <span className="sr-only">Loading delivery options</span>
      <div className="skeleton h-14" />
      <div className="skeleton h-14" />
    </div>
  );
}

function Content({ shipping, postalCode, onPickArea, onPickOption }: Omit<Props, "error">) {
  if (shipping.mode === "fallback") {
    if (!shipping.choice) return <Placeholder>Choose your province above to see the shipping cost.</Placeholder>;
    return (
      <p className="flex justify-between gap-4 border border-line-strong bg-surface px-4 py-3.5 text-sm">
        <span>Standard delivery</span>
        <span className="tabular-nums">{formatRupiah(shipping.choice.cost)}</span>
      </p>
    );
  }
  if (!shipping.hasPostalCode) return <Placeholder>Enter your postal code above to see the couriers and prices.</Placeholder>;
  if (shipping.failed) {
    return (
      <p role="alert" className="alert alert-warning">
        We couldn&apos;t load the delivery options.{" "}
        <button type="button" onClick={shipping.refresh} className="underline underline-offset-2">
          Try again
        </button>
      </p>
    );
  }
  if (shipping.area) return <RateList shipping={shipping} onPickOption={onPickOption} />;
  if (shipping.areas === null) return <Loading />;
  if (shipping.areas.length === 0) return <AreaSearch shipping={shipping} postalCode={postalCode} onPickArea={onPickArea} />;

  // One button per district of this postal code.
  const districts = [...new Map(shipping.areas.map((area) => [parseArea(area.label)?.district, area])).entries()];
  return (
    <>
      <p className="text-sm text-ink-soft">Which district (kecamatan) are you in?</p>
      <ul aria-label="Districts" className="mt-3 flex flex-wrap gap-2">
        {districts.map(([district, area]) => (
          <li key={area.id}>
            <button type="button" onClick={() => onPickArea(area)} className="border border-line-strong bg-surface px-4 py-2.5 text-sm hover:border-ink">
              {district}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** For postal codes the courier service doesn't know. */
function AreaSearch({ shipping, postalCode, onPickArea }: Pick<Props, "shipping" | "postalCode" | "onPickArea">) {
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState<ShippingArea[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  // Searches on request instead of on every key press, because the courier service limits requests per day.
  const search = async () => {
    if (searching) return;
    setAreas(null);
    if (query.trim().length < MIN_SEARCH) {
      setMessage("Type at least 3 letters.");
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
      if (result.areas.length === 0) setMessage("We couldn't find that area. Try the name of your district (kecamatan) or city.");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <p className="text-sm text-ink-soft">
        We couldn&apos;t find postal code {postalCode}. Check it above, or search for your district instead.
      </p>
      <div className="mt-4 flex gap-2">
        <input
          aria-label="Search for your district"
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
          placeholder="e.g. Kebayoran Baru"
          className="input min-w-0 flex-1"
        />
        <button type="button" onClick={search} disabled={searching} className="btn btn-secondary h-11 shrink-0">
          {searching ? "Searching…" : "Search"}
        </button>
      </div>
      <p role="status" className="field-hint empty:hidden">
        {message}
      </p>
      {areas && areas.length > 0 && (
        <ul aria-label="Matching areas" className="mt-3 max-h-72 divide-y divide-line overflow-y-auto border border-line-strong bg-surface">
          {areas.map((area) => (
            <li key={area.id}>
              <button
                type="button"
                onClick={() => {
                  shipping.setSearched(area);
                  onPickArea(area);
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

function RateList({ shipping, onPickOption }: Pick<Props, "shipping" | "onPickOption">) {
  const { options } = shipping;
  if (options === null) return <Loading />;
  if (options.length === 0) {
    return (
      <p role="alert" className="alert alert-warning">
        No courier is available for this area. Please check your address or{" "}
        <Link href="/contact" className="underline underline-offset-2">
          contact us
        </Link>
        .
      </p>
    );
  }
  return (
    <fieldset>
      <legend className="sr-only">Courier</legend>
      <div className="divide-y divide-line border border-line-strong bg-surface">
        {options.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-3 px-4 py-3.5 text-sm transition-colors hover:bg-sunken/60 has-checked:bg-sunken/60"
          >
            <input
              type="radio"
              name="shippingOption"
              checked={option.id === shipping.selectedId}
              onChange={() => {
                shipping.setOptionId(option.id);
                onPickOption();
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
  );
}

"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { getShippingOptions, searchShippingAreas } from "@/app/actions/shipping";
import {
  isPostalCode,
  parseArea,
  sameDistrict,
  type ShippingArea,
  type ShippingChoice,
  type ShippingMode,
  type ShippingOption,
} from "@/lib/shippingOptions";

type Line = { id: number; qty: number };
type Address = { postalCode: string; district: string; province: string };

/**
 * Keeps the delivery choice in step with the address and the bag. The postal code finds the courier's
 * area, and the rate is fetched again when the area or the quantities change.
 */
export function useShipping({
  initialMode,
  fallbackRates,
  lines,
  address,
  onAreasFound,
}: {
  initialMode: ShippingMode;
  fallbackRates: Record<string, number>;
  lines: Line[];
  address: Address;
  /** Called with the areas of a postal code, to fill in the rest of the address. */
  onAreasFound: (areas: ShippingArea[]) => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [lookup, setLookup] = useState<{ key: string; areas: ShippingArea[]; failed?: boolean } | null>(null);
  /** Found by name, for postal codes the courier service doesn't know. */
  const [searched, setSearched] = useState<ShippingArea | null>(null);
  const [optionId, setOptionId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [quote, setQuote] = useState<{ key: string; options: ShippingOption[]; failed?: boolean } | null>(null);

  const { postalCode, district, province } = address;
  const areasFound = useEffectEvent(onAreasFound);

  const lookupKey = mode === "live" && isPostalCode(postalCode) ? `${postalCode}|${attempt}` : null;
  useEffect(() => {
    if (!lookupKey) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchShippingAreas(postalCode)
        .then((result) => {
          if (cancelled) return;
          if (result.status === "unavailable") {
            setMode("fallback");
            return;
          }
          const areas = result.areas.filter((area) => parseArea(area.label)?.postalCode === postalCode);
          setLookup({ key: lookupKey, areas });
          areasFound(areas);
        })
        .catch(() => {
          if (!cancelled) setLookup({ key: lookupKey, areas: [], failed: true });
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lookupKey, postalCode]);

  const currentLookup = lookup && lookup.key === lookupKey ? lookup : null;
  const area = useMemo(() => {
    const areas = currentLookup?.areas ?? [];
    const inDistrict = (a: ShippingArea) => sameDistrict(parseArea(a.label)?.district ?? "", district);
    const match = areas.find(inDistrict);
    if (match) return match;
    // A postal code with a single district leaves nothing to choose, however the customer spells it.
    if (new Set(areas.map((a) => parseArea(a.label)?.district)).size === 1) return areas[0];
    if (!searched || !inDistrict(searched)) return null;
    const searchedCode = parseArea(searched.label)?.postalCode ?? "";
    return searchedCode === postalCode || !isPostalCode(searchedCode) ? searched : null;
  }, [currentLookup, district, searched, postalCode]);
  const areaId = area?.id ?? null;

  const linesKey = JSON.stringify(lines);
  const wantedKey = mode === "live" && areaId !== null && lines.length > 0 ? `${areaId}|${attempt}|${linesKey}` : null;

  useEffect(() => {
    if (!wantedKey || areaId === null) return;
    let cancelled = false;
    // Wait a moment, so tapping + several times asks for one rate instead of many.
    const timer = window.setTimeout(() => {
      getShippingOptions({ areaId, items: JSON.parse(linesKey) })
        .then((result) => {
          if (cancelled) return;
          if (result.status === "unavailable") setMode("fallback");
          else setQuote({ key: wantedKey, options: result.options });
        })
        .catch(() => {
          if (!cancelled) setQuote({ key: wantedKey, options: [], failed: true });
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [wantedKey, linesKey, areaId]);

  const current = quote && quote.key === wantedKey ? quote : null;
  // Options are sorted by price, so the cheapest one is preselected.
  const selected = current ? (current.options.find((o) => o.id === optionId) ?? current.options[0] ?? null) : null;

  const choice = useMemo<ShippingChoice | null>(() => {
    if (mode === "live" && areaId !== null && selected) return { type: "live", areaId, optionId: selected.id, cost: selected.cost };
    if (mode === "fallback" && province in fallbackRates) return { type: "fallback", province, cost: fallbackRates[province] };
    return null;
  }, [mode, areaId, selected, province, fallbackRates]);

  return {
    mode,
    hasPostalCode: isPostalCode(postalCode),
    /** Areas of the postal code; null while they are being looked up. */
    areas: currentLookup?.areas ?? null,
    area,
    setSearched,
    options: current?.options ?? null,
    failed: (currentLookup?.failed || current?.failed) ?? false,
    selectedId: selected?.id ?? null,
    setOptionId,
    choice,
    switchToFallback: () => setMode("fallback"),
    refresh: () => setAttempt((n) => n + 1),
  };
}

export type Shipping = ReturnType<typeof useShipping>;

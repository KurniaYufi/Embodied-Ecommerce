"use client";

import { useEffect, useMemo, useState } from "react";
import { getShippingOptions } from "@/app/actions/shipping";
import type { ShippingArea, ShippingChoice, ShippingMode, ShippingOption } from "@/lib/shippingOptions";

type Line = { id: number; qty: number };

/** Keeps the delivery choice in step with the bag: the rate is fetched again when quantities change. */
export function useShipping(initialMode: ShippingMode, fallbackRates: Record<string, number>, lines: Line[]) {
  const [mode, setMode] = useState(initialMode);
  const [area, setArea] = useState<ShippingArea | null>(null);
  const [optionId, setOptionId] = useState<string | null>(null);
  const [province, setProvince] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [quote, setQuote] = useState<{ key: string; options: ShippingOption[]; failed?: boolean } | null>(null);

  const linesKey = JSON.stringify(lines);
  const wantedKey = mode === "live" && area && lines.length > 0 ? `${area.id}|${attempt}|${linesKey}` : null;

  useEffect(() => {
    if (!wantedKey || !area) return;
    let cancelled = false;
    // Wait a moment, so tapping + several times asks for one rate instead of many.
    const timer = window.setTimeout(() => {
      getShippingOptions({ areaId: area.id, items: JSON.parse(linesKey) })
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
  }, [wantedKey, linesKey, area]);

  const current = quote && quote.key === wantedKey ? quote : null;
  // Options are sorted by price, so the cheapest one is preselected.
  const selected = current ? (current.options.find((o) => o.id === optionId) ?? current.options[0] ?? null) : null;

  const choice = useMemo<ShippingChoice | null>(() => {
    if (mode === "live" && area && selected) return { type: "live", areaId: area.id, optionId: selected.id, cost: selected.cost };
    if (mode === "fallback" && province) return { type: "fallback", province, cost: fallbackRates[province] };
    return null;
  }, [mode, area, selected, province, fallbackRates]);

  return {
    mode,
    area,
    setArea,
    options: current?.options ?? null,
    failed: current?.failed ?? false,
    selectedId: selected?.id ?? null,
    setOptionId,
    province,
    setProvince,
    fallbackRates,
    choice,
    switchToFallback: () => setMode("fallback"),
    refresh: () => setAttempt((n) => n + 1),
  };
}

export type Shipping = ReturnType<typeof useShipping>;

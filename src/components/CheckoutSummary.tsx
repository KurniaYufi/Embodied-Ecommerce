"use client";

import { useState } from "react";
import { lineIssue, useCart } from "@/contexts/CartContext";
import { formatRupiah } from "@/lib/format";
import ProductImage from "./ProductImage";
import { ChevronDownIcon } from "./Icons";

type Props = {
  /** Shown on the shipping row; null hides the row. */
  shipping: string | null;
  total: number;
  itemErrors: Record<string, string>;
};

/** Order summary beside the checkout form. On small screens it folds into a bar with the total. */
export default function CheckoutSummary({ shipping, total, itemErrors }: Props) {
  const { items, subtotal, count, open: openBag } = useCart();
  const [expanded, setExpanded] = useState(false);
  const issueOf = (item: (typeof items)[number]) => itemErrors[item.key] ?? lineIssue(item);
  // A problem with an item must stay visible, also while the summary is folded.
  const visible = expanded || items.some((item) => issueOf(item));

  return (
    <aside aria-labelledby="summary-heading" className="border-line bg-khaki/35 max-lg:border-b lg:order-2 lg:border-l">
      <div className="mx-auto w-full max-w-2xl px-4 sm:px-6 lg:sticky lg:top-0 lg:mx-0 lg:max-w-lg lg:px-12 lg:py-14">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={visible}
          aria-controls="summary-content"
          className="flex w-full items-center justify-between gap-4 py-4 text-sm lg:hidden"
        >
          <span className="flex items-center gap-2 text-ink">
            Order summary ({count})
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${visible ? "rotate-180" : ""}`} />
          </span>
          <span className="text-base font-medium tabular-nums">{formatRupiah(total)}</span>
        </button>

        <div id="summary-content" className={`${visible ? "" : "hidden"} pb-6 lg:block lg:pb-0`}>
          <div className="flex items-baseline justify-between gap-4 max-lg:pt-2">
            <h2 id="summary-heading" className="display text-2xl">
              Your order
            </h2>
            <button type="button" onClick={openBag} className="link text-[13px] text-ink-soft">
              Edit bag
            </button>
          </div>

          <ul className="mt-6 space-y-5">
            {items.map((item) => {
              const issue = issueOf(item);
              return (
                <li key={item.key} className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="h-20 w-16 overflow-hidden bg-sunken">
                      <ProductImage image={item.image} gradient={item.gradient} alt="" sizes="64px" decorative />
                    </div>
                    <span
                      aria-hidden
                      className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink-soft px-1 text-[11px] font-medium text-paper tabular-nums"
                    >
                      {item.qty}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
                      {item.size ? `Size ${item.size}` : "One size"}
                      <span className="sr-only">, quantity {item.qty}</span>
                    </p>
                    {issue && (
                      <p role="alert" className="mt-1 text-[13px] text-danger">
                        {issue}
                      </p>
                    )}
                  </div>
                  <p className="text-sm text-ink tabular-nums">{formatRupiah(item.priceValue * item.qty)}</p>
                </li>
              );
            })}
          </ul>

          <dl className="mt-8 space-y-3 border-t border-line-strong pt-6 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
            </div>
            {shipping && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="text-right tabular-nums">{shipping}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 pt-2">
              <dt className="text-base font-medium">Total</dt>
              <dd className="font-serif text-3xl font-medium tabular-nums lining-nums">{formatRupiah(total)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </aside>
  );
}

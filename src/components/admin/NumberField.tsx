"use client";

import { useLayoutEffect, useRef, useState } from "react";

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "prefix"> & {
  /** Digits only, e.g. "20000". Shown as 20.000. */
  value: string;
  onValueChange: (digits: string) => void;
  prefix?: string;
  suffix?: string;
  maxDigits?: number;
  wrapperClassName?: string;
};

/**
 * Whole-number input that only changes by typing. A browser `type="number"` field also reacts to the
 * mouse wheel and arrow keys, which makes it easy to change a price by accident.
 */
export default function NumberField({ value, onValueChange, prefix, suffix, maxDigits = 9, wrapperClassName = "", ...props }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  // Digits to the right of the cursor, so it stays in place when the dots move.
  const [cursor, setCursor] = useState<{ after: number } | null>(null);

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || !cursor || document.activeElement !== input) return;
    let position = input.value.length;
    for (let left = cursor.after; left > 0 && position > 0; ) {
      position--;
      if (input.value[position] !== ".") left--;
    }
    input.setSelectionRange(position, position);
  }, [cursor]);

  return (
    <div
      className={`flex h-11 items-center border border-line-strong bg-surface text-[15px] focus-within:border-ink focus-within:ring-1 focus-within:ring-ink hover:border-muted sm:text-sm ${wrapperClassName}`}
    >
      {prefix && <span className="pl-3.5 text-muted">{prefix}</span>}
      <input
        {...props}
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={group(value)}
        onChange={(e) => {
          const { value: text, selectionStart } = e.target;
          setCursor({ after: text.slice(selectionStart ?? text.length).replace(/\D/g, "").length });
          const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
          if (digits.length <= maxDigits) onValueChange(digits);
        }}
        className="w-full min-w-0 bg-transparent px-3.5 tabular-nums placeholder:text-subtle outline-none!"
      />
      {suffix && <span className="pr-3.5 text-muted">{suffix}</span>}
    </div>
  );
}

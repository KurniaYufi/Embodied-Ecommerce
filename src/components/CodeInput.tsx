"use client";

import { useId, useState } from "react";

type Props = {
  label: string;
  length?: number;
  value: string;
  onChange: (code: string) => void;
  /** Called once the last digit is in. */
  onComplete: (code: string) => void;
  error?: string | null;
  hint?: string;
  disabled?: boolean;
};

/**
 * One box per digit. Behind the boxes is a single real input, so pasting, deleting, code suggestions
 * on phones and screen readers all work as they do in a normal field.
 */
export default function CodeInput({ label, length = 6, value, onChange, onComplete, error, hint, disabled }: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <div aria-hidden className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              className={`flex h-14 items-center justify-center border bg-surface text-2xl font-medium tabular-nums transition-colors sm:h-16 ${
                error ? "border-danger" : focused && i === active ? "border-ink ring-1 ring-ink" : value[i] ? "border-ink-soft" : "border-line-strong"
              }`}
            >
              {value[i] ?? (focused && i === active && <span className="h-6 w-px animate-pulse bg-ink" />)}
            </span>
          ))}
        </div>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          readOnly={disabled}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Digits are always added and removed at the end, which is where the active box is.
          onSelect={(e) => {
            const end = e.currentTarget.value.length;
            if (e.currentTarget.selectionStart !== end) e.currentTarget.setSelectionRange(end, end);
          }}
          onChange={(e) => {
            const code = e.target.value.replace(/\D/g, "").slice(0, length);
            if (code === value) return;
            onChange(code);
            if (code.length === length) onComplete(code);
          }}
          className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { PlusIcon } from "@/components/Icons";
import { CHART_FIELDS, type ChartDraft, type ChartField } from "@/lib/productForm";

const LABELS: Record<ChartField, string> = {
  bust: "Bust",
  waist: "Waist",
  waistMin: "Smallest waist",
  hip: "Hip",
  length: "Length",
  lengthMin: "Shortest length",
};

const BASIS = [
  { value: "around", label: "All the way around" },
  { value: "flat", label: "Laid flat, side to side" },
] as const;

type Props = { draft: ChartDraft; sizes: string[]; onChange: (draft: ChartDraft) => void };

export default function SizeChartEditor({ draft, sizes, onChange }: Props) {
  const several = draft.parts.length > 1;
  const setPart = (index: number, patch: Partial<ChartDraft["parts"][number]>) =>
    onChange({ ...draft, parts: draft.parts.map((part, i) => (i === index ? { ...part, ...patch } : part)) });

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        In cm. Leave a box empty if it doesn&apos;t apply. Fill in the smallest waist only when the waist is elastic, and the
        shortest length only when the hem is uneven.
      </p>

      <fieldset>
        <legend className="label">How did you measure the width?</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {BASIS.map((option) => (
            <label key={option.value} className="flex items-center gap-2">
              <input
                type="radio"
                name="chart-basis"
                checked={draft.basis === option.value}
                onChange={() => onChange({ ...draft, basis: option.value })}
                className="h-4 w-4 accent-ink"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      {draft.parts.map((part, index) => (
        <div key={index} className="border border-line bg-surface p-4">
          {several && (
            <div className="mb-4 flex items-end gap-4">
              <label className="min-w-0 flex-1">
                <span className="label">Name of this piece</span>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="For example: Top"
                  value={part.name}
                  onChange={(e) => setPart(index, { name: e.target.value })}
                  className="input"
                />
              </label>
              <button
                type="button"
                onClick={() => onChange({ ...draft, parts: draft.parts.filter((_, i) => i !== index) })}
                className="link py-3 text-sm text-danger"
              >
                Remove
              </button>
            </div>
          )}
          <div className="space-y-5">
            {sizes.map((size) => (
              <div key={size}>
                <p className="mb-2 text-sm font-medium">Size {size}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {CHART_FIELDS.map((field) => (
                    <label key={field} className="flex flex-col justify-end">
                      <span className="mb-1 block text-[13px] text-muted">{LABELS[field]}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        maxLength={6}
                        value={part.cells[size]?.[field] ?? ""}
                        onChange={(e) =>
                          setPart(index, {
                            cells: { ...part.cells, [size]: { ...part.cells[size], [field]: e.target.value.replace(/[^\d.,]/g, "") } },
                          })
                        }
                        className="input tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {draft.parts.length < 5 && (
        <button
          type="button"
          onClick={() => onChange({ ...draft, parts: [...draft.parts, { name: "", cells: {} }] })}
          className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink"
        >
          <PlusIcon className="h-4 w-4" /> Add another piece (for sets, like a top with a skirt)
        </button>
      )}
    </div>
  );
}

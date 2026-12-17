/** One size of a garment, in cm. `part` names the piece when a product is a set, e.g. "Top". */
export type SizeChartRow = {
  part?: string;
  size: string;
  bust?: number;
  waist?: number;
  /** Elastic waist: the relaxed size; `waist` is then the stretched one. */
  waistMin?: number;
  hip?: number;
  length?: number;
  /** Shortest point of an uneven hem; `length` is then the longest one. */
  lengthMin?: number;
};

/** flat: across the garment lying flat. around: the full circumference. */
export type SizeChart = { basis: "flat" | "around"; rows: SizeChartRow[] };

export const MEASURES = ["bust", "waist", "hip", "length"] as const;

const isOptionalNumber = (value: unknown) => value === undefined || typeof value === "number";

/** Reads a stored chart: `{ basis, rows }`, or a plain list of rows measured flat. */
export function parseSizeChart(value: unknown): SizeChart | null {
  const isList = Array.isArray(value);
  const stored = value as { basis?: unknown; rows?: unknown } | null;
  const list: unknown = isList ? value : stored?.rows;
  if (!Array.isArray(list)) return null;

  const rows = list.filter(
    (row): row is SizeChartRow =>
      typeof row === "object" &&
      row !== null &&
      typeof row.size === "string" &&
      (row.part === undefined || typeof row.part === "string") &&
      [...MEASURES, "waistMin", "lengthMin"].every((key) => isOptionalNumber(row[key])) &&
      MEASURES.some((key) => typeof row[key] === "number"),
  );
  if (rows.length === 0) return null;
  return { basis: !isList && stored?.basis === "around" ? "around" : "flat", rows };
}

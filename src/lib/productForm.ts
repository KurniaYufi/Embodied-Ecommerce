/** Limits shared by the admin product form and the server. */
import { parseSizeChart, type SizeChart, type SizeChartRow } from "./sizeChart";

export const MAX_PRODUCT_PHOTOS = 12;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Row name in the size chart of products that come in one size. */
export const ONE_SIZE = "One Size";

const COMMON_SIZES = ["XXS", "XS", "XS-S", "S", "S-M", "M", "M-L", "L", "L-XL", "XL", "XXL", "XXXL"];

/** Usual clothing order, then anything else in the order it was added. */
export function sortSizeLabels(labels: string[]): string[] {
  const rank = (label: string) => {
    const index = COMMON_SIZES.indexOf(label.toUpperCase());
    return index === -1 ? COMMON_SIZES.length : index;
  };
  return [...labels].sort((a, b) => rank(a) - rank(b));
}

export const CHART_FIELDS = ["bust", "waist", "waistMin", "hip", "length", "lengthMin"] as const;
export type ChartField = (typeof CHART_FIELDS)[number];

/** The size chart while it is being edited: text as typed, per size label. */
export type ChartDraft = {
  basis: SizeChart["basis"];
  parts: { name: string; cells: Record<string, Partial<Record<ChartField, string>>> }[];
};

export function chartToDraft(value: unknown): ChartDraft {
  const chart = parseSizeChart(value);
  if (!chart) return { basis: "around", parts: [{ name: "", cells: {} }] };
  const names = [...new Set(chart.rows.map((row) => row.part ?? ""))];
  return {
    basis: chart.basis,
    parts: names.map((name) => ({
      name,
      cells: Object.fromEntries(
        chart.rows
          .filter((row) => (row.part ?? "") === name)
          .map((row) => [
            row.size,
            Object.fromEntries(CHART_FIELDS.flatMap((field) => (row[field] === undefined ? [] : [[field, String(row[field])]]))),
          ]),
      ),
    })),
  };
}

/** Turns the typed text into a chart for the given sizes, or says what is wrong. Empty cells are left out. */
export function draftToChart(draft: ChartDraft, sizes: string[]): { chart: SizeChart | null } | { error: string } {
  const rows: SizeChartRow[] = [];
  const filledParts = new Set<string>();
  for (const part of draft.parts) {
    const name = part.name.trim();
    const partRows: SizeChartRow[] = [];
    for (const size of sizes) {
      const row: SizeChartRow = { ...(name ? { part: name } : {}), size };
      for (const field of CHART_FIELDS) {
        const text = (part.cells[size]?.[field] ?? "").trim().replace(",", ".");
        if (!text) continue;
        const value = Number(text);
        if (!Number.isFinite(value) || value <= 0 || value > 300) return { error: `“${text}” in the size chart is not a valid number of cm.` };
        row[field] = value;
      }
      if (row.waistMin !== undefined && (row.waist === undefined || row.waistMin >= row.waist)) {
        return { error: "In the size chart, the smallest waist must be smaller than the waist." };
      }
      if (row.lengthMin !== undefined && (row.length === undefined || row.lengthMin >= row.length)) {
        return { error: "In the size chart, the shortest length must be smaller than the length." };
      }
      if (CHART_FIELDS.some((field) => row[field] !== undefined)) partRows.push(row);
    }
    if (partRows.length === 0) continue;
    if (draft.parts.length > 1 && !name) return { error: "Give every piece in the size chart a name, for example Top or Skirt." };
    if (filledParts.has(name)) return { error: `The size chart has two pieces called “${name}”.` };
    filledParts.add(name);
    rows.push(...partRows);
  }
  return { chart: rows.length > 0 ? { basis: draft.basis, rows } : null };
}

export type SizeChartRow = { size: string; bust: number; waist: number; length: number };

export function parseSizeChart(value: unknown): SizeChartRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (r): r is SizeChartRow =>
      typeof r === "object" &&
      r !== null &&
      typeof r.size === "string" &&
      typeof r.bust === "number" &&
      typeof r.waist === "number" &&
      typeof r.length === "number"
  );
}

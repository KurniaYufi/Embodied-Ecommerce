import { MEASURES, type SizeChart, type SizeChartRow } from "@/lib/sizeChart";

const LABELS = { bust: "Bust", waist: "Waist", hip: "Hip", length: "Length" };

function cell(row: SizeChartRow, measure: (typeof MEASURES)[number]) {
  const value = row[measure];
  if (value === undefined) return "-";
  const from = measure === "length" ? row.lengthMin : measure === "waist" ? row.waistMin : undefined;
  return from === undefined ? `${value} cm` : `${from} to ${value} cm`;
}

/** Size chart with one table per piece, so a set shows its top and skirt separately. */
export default function SizeChartTable({ chart, name }: { chart: SizeChart; name: string }) {
  const parts = [...new Set(chart.rows.map((row) => row.part))];
  const elastic = chart.rows.some((row) => row.waistMin !== undefined);
  const unevenHem = chart.rows.some((row) => row.lengthMin !== undefined);

  return (
    <div>
      <div className="space-y-5">
        {parts.map((part) => {
          const rows = chart.rows.filter((row) => row.part === part);
          const measures = MEASURES.filter((measure) => rows.some((row) => row[measure] !== undefined));
          return (
            <div key={part ?? ""}>
              {part && <p className="mb-2 text-sm font-medium text-ink">{part}</p>}
              <div className="overflow-x-auto border border-line">
                <table className="w-full whitespace-nowrap text-left sm:table-fixed text-sm">
                  <caption className="sr-only">{`${name}${part ? `, ${part.toLowerCase()}` : ""}: measurements in centimetres`}</caption>
                  <thead className="bg-sunken">
                    <tr className="text-[11px] tracking-[0.14em] text-muted uppercase">
                      <th scope="col" className="px-3 py-3 sm:px-4 font-medium">
                        Size
                      </th>
                      {measures.map((measure) => (
                        <th key={measure} scope="col" className="px-3 py-3 sm:px-4 font-medium">
                          {LABELS[measure]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((row) => (
                      <tr key={row.size}>
                        <th scope="row" className="px-3 py-3 sm:px-4 font-medium text-ink">
                          {row.size}
                        </th>
                        {measures.map((measure) => (
                          <td key={measure} className="px-3 py-3 sm:px-4 text-ink-soft tabular-nums">
                            {cell(row, measure)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[13px] text-muted">
        {chart.basis === "around"
          ? "Garment measurements. Width is measured all the way around."
          : "Garment measurements, taken flat."}
        {elastic && " The waist is elastic, so it stretches from the smaller to the larger number."}
        {unevenHem && " The hem is uneven, so length runs from the shortest to the longest point."}
      </p>
    </div>
  );
}

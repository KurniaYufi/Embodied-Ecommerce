import type { SizeChartRow } from "@/lib/sizeChart";

export default function SizeChartTable({ rows, caption }: { rows: SizeChartRow[]; caption: string }) {
  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[20rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-sunken">
          <tr className="text-[11px] tracking-[0.14em] text-muted uppercase">
            <th scope="col" className="px-4 py-3 font-medium">Size</th>
            <th scope="col" className="px-4 py-3 font-medium">Bust</th>
            <th scope="col" className="px-4 py-3 font-medium">Waist</th>
            <th scope="col" className="px-4 py-3 font-medium">Length</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.size}>
              <th scope="row" className="px-4 py-3 font-medium text-ink">
                {r.size}
              </th>
              <td className="px-4 py-3 text-ink-soft tabular-nums">{r.bust} cm</td>
              <td className="px-4 py-3 text-ink-soft tabular-nums">{r.waist} cm</td>
              <td className="px-4 py-3 text-ink-soft tabular-nums">{r.length} cm</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

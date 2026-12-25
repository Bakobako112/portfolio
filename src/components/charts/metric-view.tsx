import { describeSpec } from "@/features/analyst/describe";
import { isTimeDimension, type MetricResult } from "@/features/metrics/spec";
import { formatDay, formatMeasure, formatMonth } from "@/lib/format";
import { BarList } from "./bar-list";
import { LineChart } from "./line-chart";

export function MetricView({ result, height }: { result: MetricResult; height?: number }) {
  const { spec, rows } = result;
  if (spec.by === "none") return null;
  if (rows.length === 0) return <p className="text-sm text-muted">No sales match these filters.</p>;
  if (!isTimeDimension(spec.by)) return <BarList rows={rows} measure={spec.measure} />;
  return (
    <>
      <LineChart rows={rows} measure={spec.measure} by={spec.by} label={describeSpec(spec)} height={height} />
      <DataTable result={result} />
    </>
  );
}

function DataTable({ result: { spec, rows } }: { result: MetricResult }) {
  const hasPrevious = rows.some((r) => r.previous !== undefined);
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit text-muted hover:text-ink">Show as a table</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg ring-1 ring-line" tabIndex={0} role="region" aria-label={describeSpec(spec)}>
        <table className="w-full tabular-nums">
          <thead className="sticky top-0 bg-surface text-left">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">{spec.by === "month" ? "Month" : spec.by === "week" ? "Week of" : "Day"}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">This period</th>
              {hasPrevious && <th scope="col" className="px-3 py-2 text-right font-semibold">Period before</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-line">
                <td className="px-3 py-1.5">{spec.by === "month" ? formatMonth(r.key) : formatDay(r.key)}</td>
                <td className="px-3 py-1.5 text-right">{formatMeasure(spec.measure, r.value)}</td>
                {hasPrevious && <td className="px-3 py-1.5 text-right text-muted">{formatMeasure(spec.measure, r.previous ?? 0)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

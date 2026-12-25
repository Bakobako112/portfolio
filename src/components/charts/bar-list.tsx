import type { Measure, MetricRow } from "@/features/metrics/spec";
import { change, formatChange, formatMeasure } from "@/lib/format";

export function BarList({ rows, measure, limit = 8 }: { rows: MetricRow[]; measure: Measure; limit?: number }) {
  const shown = rows.slice(0, limit);
  const max = Math.max(...shown.map((r) => r.value), 1);
  return (
    <>
      <ul className="grid gap-2.5">
        {shown.map((row) => {
          const delta = change(row.value, row.previous);
          return (
            <li key={row.key} className="group text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate">{row.label}</span>
                <span className="flex items-baseline gap-2 tabular-nums">
                  {delta !== null && <span className="hidden text-muted sm:inline">{formatChange(delta)}</span>}
                  <strong className="min-w-16 text-right font-semibold">{formatMeasure(measure, row.value)}</strong>
                </span>
              </div>
              <div className="mt-1 h-2.5">
                <div className="h-full min-w-0.5 rounded-r bg-chart transition-opacity group-hover:opacity-75" style={{ width: `${(row.value / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > limit && <p className="mt-3 text-sm text-muted">And {rows.length - limit} more.</p>}
    </>
  );
}

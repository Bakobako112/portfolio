"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dimension, Measure, MetricRow } from "@/features/metrics/spec";
import { formatAxis, formatDay, formatMeasure, formatMonth } from "@/lib/format";
import { labelIndexes, niceTicks } from "./scale";

const MARGIN = { top: 12, right: 14, bottom: 26, left: 58 };

type Props = { rows: MetricRow[]; measure: Measure; by: Dimension; label: string; height?: number; previousLabel?: string };

export function LineChart({ rows, measure, by, label, height = 260, previousLabel = "Period before" }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const tipId = useId();

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const hasPrevious = rows.some((r) => r.previous !== undefined);
  const ticks = niceTicks(Math.max(...rows.map((r) => Math.max(r.value, r.previous ?? 0))));
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  const x = (i: number) => MARGIN.left + (rows.length === 1 ? plotWidth / 2 : (i / (rows.length - 1)) * plotWidth);
  const y = (value: number) => MARGIN.top + plotHeight * (1 - value / ticks[ticks.length - 1]);
  const path = (get: (r: MetricRow) => number) => rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(get(r)).toFixed(1)}`).join("");
  const name = (key: string) => (by === "month" ? formatMonth(key) : by === "week" ? `Week of ${formatDay(key)}` : formatDay(key));
  const axisName = (key: string) => (by === "month" ? formatMonth(key) : formatDay(key));

  const nearest = (clientX: number) => {
    const left = frame.current!.getBoundingClientRect().left;
    const ratio = (clientX - left - MARGIN.left) / plotWidth;
    return Math.min(rows.length - 1, Math.max(0, Math.round(ratio * (rows.length - 1))));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = active ?? rows.length - 1;
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: rows.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(rows.length - 1, Math.max(0, active === null ? at : next)));
  };

  const point = active === null ? null : rows[active];
  return (
    <figure className="m-0">
      {hasPrevious && (
        <figcaption className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <LegendKey className="bg-chart">This period</LegendKey>
          <LegendKey className="bg-chart-quiet">{previousLabel}</LegendKey>
        </figcaption>
      )}
      <div
        ref={frame} className="relative touch-pan-y rounded-md" tabIndex={0} role="application"
        aria-label={`${label}. Use the arrow keys to read values.`} aria-describedby={tipId}
        onPointerMove={(e) => setActive(nearest(e.clientX))} onPointerDown={(e) => setActive(nearest(e.clientX))}
        onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onKeyDown={onKeyDown}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="block w-full" aria-hidden="true">
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
              <text x={MARGIN.left - 10} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted text-xs tabular-nums">
                {formatAxis(measure, tick)}
              </text>
            </g>
          ))}
          {labelIndexes(rows.length, Math.max(2, Math.floor(plotWidth / 90))).map((i) => (
            <text key={i} x={x(i)} y={height - 6} className="fill-muted text-xs"
              textAnchor={i === rows.length - 1 && rows.length > 1 ? "end" : i === 0 && rows.length > 1 ? "start" : "middle"}>
              {axisName(rows[i].key)}
            </text>
          ))}
          <path d={`${path((r) => r.value)}L${x(rows.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--chart)" fillOpacity={0.09} />
          {hasPrevious && <path d={path((r) => r.previous ?? 0)} fill="none" stroke="var(--chart-quiet)" strokeWidth={2} strokeLinejoin="round" />}
          <path d={path((r) => r.value)} fill="none" stroke="var(--chart)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {active !== null && point && (
            <>
              <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + plotHeight} stroke="var(--muted)" />
              {point.previous !== undefined && <circle cx={x(active)} cy={y(point.previous)} r={4.5} fill="var(--chart-quiet)" stroke="var(--surface)" strokeWidth={2} />}
              <circle cx={x(active)} cy={y(point.value)} r={5} fill="var(--chart)" stroke="var(--surface)" strokeWidth={2} />
            </>
          )}
        </svg>
        <div id={tipId} aria-live="polite">
          {active !== null && point && (
            <div
              className="pointer-events-none absolute top-1 z-10 rounded-lg bg-surface px-3 py-2 text-sm whitespace-nowrap shadow-lg ring-1 ring-line"
              style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
            >
              <p className="text-muted">{name(point.key)}</p>
              <TipRow className="bg-chart" value={formatMeasure(measure, point.value)}>This period</TipRow>
              {point.previous !== undefined && (
                <TipRow className="bg-chart-quiet" value={formatMeasure(measure, point.previous)}>{previousLabel}</TipRow>
              )}
            </div>
          )}
        </div>
      </div>
    </figure>
  );
}

function LegendKey({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className="flex items-center gap-2"><i className={`h-0.5 w-4 rounded-full ${className}`} />{children}</span>;
}

function TipRow({ className, value, children }: { className: string; value: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2">
      <i className={`h-0.5 w-3 rounded-full ${className}`} /><strong className="font-semibold">{value}</strong>
      <span className="text-muted">{children}</span>
    </p>
  );
}

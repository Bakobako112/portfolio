import {
  addDays, isTimeDimension, metricSpecSchema,
  type Dimension, type Filters, type Measure, type MetricResult, type MetricSpec,
} from "@/features/metrics/spec";
import { PRODUCTS } from "@/lib/catalog";
import { change, formatChange, formatDay, formatMeasure, formatMonth } from "@/lib/format";
import { describeRange, MEASURE_LABEL } from "./describe";

export function parseQuestion(question: string, today: string, previous?: MetricSpec): MetricSpec | null {
  const q = ` ${question.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ")} `;
  const has = (pattern: RegExp) => pattern.test(q);

  const filters = findFilters(q);
  const measure = findMeasure(has);
  const by = findDimension(has, filters);
  const range = findRange(q, today);
  const recognised = measure || by || range || Object.keys(filters).length > 0;
  if (!recognised) return null;

  const base = previous && has(/^ (and|what about|how about|now|same|but|ok|then) /) ? previous : null;
  const resolvedBy = by ?? base?.by ?? "none";
  const spec = {
    measure: measure ?? base?.measure ?? "revenue",
    by: resolvedBy,
    ...(range ?? (base ? { from: base.from, to: base.to } : { from: addDays(today, -29), to: today })),
    filters: { ...base?.filters, ...filters },
    compare: resolvedBy === "none" || has(/ (compare|compared|versus|vs|change|changed|growth|growing|than) /),
  };
  const parsed = metricSpecSchema.safeParse(spec);
  return parsed.success ? parsed.data : null;
}

type Has = (pattern: RegExp) => boolean;

function findMeasure(has: Has): Measure | null {
  if (has(/ (average|aov|typical|mean) | per order /)) return "average_order";
  if (has(/ orders? /)) return "orders";
  if (has(/ (units?|best-?sell\w*|best sell\w*|most popular|popular|how many|sold) /)) return "units";
  if (has(/ (revenue|sales|earn\w*|money|takings|make|made|income|sell\w*|doing) /)) return "revenue";
  return null;
}

function findDimension(has: Has, filters: Filters): Dimension | null {
  if (has(/ (daily|by day|per day|each day|day by day|over time|trend\w*) /)) return "day";
  if (has(/ (weekly|by week|per week|each week) /)) return "week";
  if (has(/ (monthly|by month|per month|each month|month by month) /)) return "month";
  if (has(/ (regions?|where) /)) return "region";
  if (has(/ channels? /)) return "channel";
  if (has(/ (by type|by kind|by category|categories|kinds?|types) /)) return "kind";
  const asksForRanking = has(/ (top|best|popular|most|worst|which|by product|products|each kite|what sells) /);
  return asksForRanking && !filters.product ? "product" : null;
}

function findFilters(q: string): Filters {
  const filters: Filters = {};
  const product = PRODUCTS.find((p) => q.includes(` ${p.id} `) || q.includes(` ${p.id}s `));
  if (product) filters.product = product.id;
  if (/ stunt /.test(q)) filters.kind = "stunt";
  else if (/ accessor(y|ies) /.test(q)) filters.kind = "accessory";
  else if (/ single[- ]line /.test(q)) filters.kind = "single_line";
  if (/ northeast /.test(q)) filters.region = "northeast";
  else if (/ midwest /.test(q)) filters.region = "midwest";
  else if (/ canad(a|ian) /.test(q)) filters.region = "canada";
  else if (/ (the |out )west /.test(q)) filters.region = "west";
  else if (/ the south /.test(q)) filters.region = "south";
  if (/ (beach|stall) /.test(q)) filters.channel = "stall";
  else if (/ online /.test(q)) filters.channel = "online";
  else if (/ wholesale /.test(q)) filters.channel = "wholesale";
  return filters;
}

function findRange(q: string, today: string): { from: string; to: string } | null {
  const last = q.match(/ (?:last|past|previous) (\d{1,3}) (day|week|month)s? /);
  if (last) {
    const days = Number(last[1]) * { day: 1, week: 7, month: 30 }[last[2] as "day" | "week" | "month"];
    return { from: addDays(today, 1 - Math.min(Math.max(days, 1), 400)), to: today };
  }
  if (/ yesterday /.test(q)) return { from: addDays(today, -1), to: addDays(today, -1) };
  if (/ today /.test(q)) return { from: today, to: today };
  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7));
  if (/ this week /.test(q)) return { from: monday, to: today };
  if (/ last week /.test(q)) return { from: addDays(monday, -7), to: addDays(monday, -1) };
  const firstOfMonth = `${today.slice(0, 7)}-01`;
  if (/ this month /.test(q)) return { from: firstOfMonth, to: today };
  if (/ last month /.test(q)) {
    const end = addDays(firstOfMonth, -1);
    return { from: `${end.slice(0, 7)}-01`, to: end };
  }
  if (/ (this year|year to date) /.test(q)) return { from: `${today.slice(0, 4)}-01-01`, to: today };
  if (/ (past|last) year /.test(q)) return { from: addDays(today, -364), to: today };
  return null;
}

export const CANNOT_ANSWER =
  "I can't match that to a sales figure. This version looks for keywords, so try naming a figure (revenue, orders, units, average order) and a period, like “revenue by region last 90 days”.";

export function summarise({ spec, rows, total, previousTotal }: MetricResult): string {
  const show = (value: number) => formatMeasure(spec.measure, value);
  const name = MEASURE_LABEL[spec.measure];
  const range = describeRange(spec);
  if (total === 0) return `There were no matching sales for ${range}.`;

  const delta = change(total, previousTotal);
  const comparison = delta === null ? "" : ` ${formatChange(delta)} on the period before, which had ${show(previousTotal!)}.`;
  const headline = `${name} for ${range}: ${show(total)}.${comparison}`;
  if (spec.by === "none" || rows.length < 2) return headline;

  const best = rows.reduce((a, b) => (b.value > a.value ? b : a));
  if (isTimeDimension(spec.by)) {
    const when = spec.by === "month" ? formatMonth(best.key) : formatDay(best.key);
    return `${headline} The highest ${spec.by} was ${spec.by === "week" ? `the week of ${when}` : when}, at ${show(best.value)}.`;
  }
  // one order can be in several groups, so a % would be wrong
  const share = spec.measure === "revenue" || spec.measure === "units" ? `, ${Math.round((best.value / total) * 100)}% of the total` : "";
  return `${headline} ${best.label} came first with ${show(best.value)}${share}, ahead of ${rows[1].label} with ${show(rows[1].value)}.`;
}

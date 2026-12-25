import { addDays, type MetricSpec } from "@/features/metrics/spec";

type Expected = Partial<Pick<MetricSpec, "measure" | "by" | "from" | "to" | "filters">>;
export type EvalCase = {
  question: string;
  // null = shouldn't query anything
  expect: ((today: string) => Expected) | null;
  keywords: boolean;
};

const lastDays = (today: string, days: number) => ({ from: addDays(today, 1 - days), to: today });

export const EVAL_CASES: EvalCase[] = [
  { question: "What was revenue in the last 30 days?", expect: (t) => ({ measure: "revenue", by: "none", ...lastDays(t, 30) }), keywords: true },
  { question: "How many orders did we get yesterday?", expect: (t) => ({ measure: "orders", by: "none", from: addDays(t, -1), to: addDays(t, -1) }), keywords: true },
  { question: "Revenue by region over the last 90 days", expect: (t) => ({ measure: "revenue", by: "region", ...lastDays(t, 90) }), keywords: true },
  { question: "Which kites are the best sellers?", expect: () => ({ measure: "units", by: "product" }), keywords: true },
  { question: "What's our average order at the beach stall?", expect: () => ({ measure: "average_order", filters: { channel: "stall" } }), keywords: true },
  { question: "Show daily revenue for stunt kites over the past 2 weeks", expect: (t) => ({ measure: "revenue", by: "day", ...lastDays(t, 14), filters: { kind: "stunt" } }), keywords: true },
  { question: "How many Kestrels have we sold this month?", expect: (t) => ({ measure: "units", from: `${t.slice(0, 7)}-01`, to: t, filters: { product: "kestrel" } }), keywords: true },
  { question: "Monthly orders from Canada over the past year", expect: () => ({ measure: "orders", by: "month", filters: { region: "canada" } }), keywords: true },
  { question: "What's the capital of France?", expect: null, keywords: true },
  // keywords can't get these
  { question: "Are people spending more each time they buy than they were a month ago?", expect: () => ({ measure: "average_order" }), keywords: false },
  { question: "Is the shop on the sand pulling its weight?", expect: () => ({ filters: { channel: "stall" } }), keywords: false },
  { question: "What do our trade customers buy most?", expect: () => ({ by: "product", filters: { channel: "wholesale" } }), keywords: false },
];

export function matches(spec: MetricSpec, expected: Expected): boolean {
  const { filters = {}, ...rest } = expected;
  return Object.entries(rest).every(([key, value]) => spec[key as keyof MetricSpec] === value)
    && Object.entries(filters).every(([key, value]) => spec.filters[key as keyof MetricSpec["filters"]] === value);
}

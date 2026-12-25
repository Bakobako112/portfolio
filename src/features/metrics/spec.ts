import { z } from "zod";
import { CHANNELS, KINDS, PRODUCT_IDS, REGIONS } from "@/lib/catalog";

export const MEASURES = ["revenue", "orders", "units", "average_order"] as const;
export type Measure = (typeof MEASURES)[number];

export const TIME_DIMENSIONS = ["day", "week", "month"] as const;
export const DIMENSIONS = ["none", ...TIME_DIMENSIONS, "product", "kind", "region", "channel"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s), "Not a real date");

export const filtersSchema = z.object({
  product: z.enum(PRODUCT_IDS).optional(),
  kind: z.enum(KINDS).optional(),
  region: z.enum(REGIONS).optional(),
  channel: z.enum(CHANNELS).optional(),
});
export type Filters = z.infer<typeof filtersSchema>;

export const metricSpecSchema = z.object({
  measure: z.enum(MEASURES).describe("average_order is revenue divided by the number of orders."),
  by: z.enum(DIMENSIONS).describe("How to group the result. Use none for a single figure."),
  from: isoDate.describe("First day included, UTC."),
  to: isoDate.describe("Last day included, UTC."),
  filters: filtersSchema.default({}).describe("Only set a filter the question asks for."),
  compare: z.boolean().default(false).describe("Also return the equally long period just before `from`."),
}).refine((s) => s.from <= s.to, { message: "`from` must not be after `to`", path: ["from"] })
  .refine((s) => daysBetween(s.from, s.to) <= 400, { message: "The longest range is 400 days", path: ["from"] });
export type MetricSpec = z.infer<typeof metricSpecSchema>;

export type MetricRow = { key: string; label: string; value: number; previous?: number };
export type MetricResult = {
  spec: MetricSpec;
  rows: MetricRow[];
  total: number;
  previousTotal: number | null;
};

const DAY = 86_400_000;
export const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) => toIsoDate(new Date(Date.parse(iso) + days * DAY));
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
export const isTimeDimension = (by: Dimension) => (TIME_DIMENSIONS as readonly string[]).includes(by);

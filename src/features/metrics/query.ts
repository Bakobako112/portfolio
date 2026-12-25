import { and, eq, gte, isNull, lt, min, or, sql, type SQL } from "drizzle-orm";
import { orderItems, orders, products } from "@/db/schema";
import type { Db } from "@/db/types";
import { CHANNEL_LABEL, KIND_LABEL, REGION_LABEL } from "@/lib/catalog";
import {
  addDays, daysBetween, isTimeDimension, toIsoDate,
  type Dimension, type Filters, type Measure, type MetricResult, type MetricRow, type MetricSpec,
} from "./spec";

const revenue = sql`coalesce(sum(${orderItems.quantity} * ${orderItems.unitCents}), 0)`;
const orderCount = sql`count(distinct ${orders.id})`;
const MEASURE_SQL: Record<Measure, SQL> = {
  revenue,
  orders: orderCount,
  units: sql`coalesce(sum(${orderItems.quantity}), 0)`,
  average_order: sql`coalesce(${revenue}::float8 / nullif(${orderCount}, 0), 0)`,
};

const bucket = (unit: "day" | "week" | "month") =>
  sql`to_char(date_trunc(${sql.raw(`'${unit}'`)}, ${orders.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`;
const DIMENSION_SQL: Record<Exclude<Dimension, "none">, SQL> = {
  day: bucket("day"),
  week: bucket("week"),
  month: bucket("month"),
  product: sql`${products.name}`,
  kind: sql`${products.kind}`,
  region: sql`${orders.region}`,
  channel: sql`${orders.channel}`,
};
const LABELS: Partial<Record<Dimension, Record<string, string>>> = {
  kind: KIND_LABEL, region: REGION_LABEL, channel: CHANNEL_LABEL,
};

export function visibleTo(workspaceId: string) {
  return or(isNull(orders.workspaceId), eq(orders.workspaceId, workspaceId));
}

function conditions(workspaceId: string, from: Date, until: Date, filters: Filters) {
  return and(
    visibleTo(workspaceId),
    gte(orders.createdAt, from),
    lt(orders.createdAt, until),
    filters.product ? eq(orderItems.productId, filters.product) : undefined,
    filters.kind ? eq(products.kind, filters.kind) : undefined,
    filters.region ? eq(orders.region, filters.region) : undefined,
    filters.channel ? eq(orders.channel, filters.channel) : undefined,
  );
}

export async function runMetric(
  db: Db, workspaceId: string, spec: MetricSpec, now = new Date(),
): Promise<MetricResult> {
  const select = async (from: Date, until: Date, by: Dimension) => {
    const value = sql<number>`${MEASURE_SQL[spec.measure]}`.mapWith(Number);
    const key = by === "none" ? sql<string>`'all'` : sql<string>`${DIMENSION_SQL[by]}`;
    const query = db.select({ key: key.as("key"), value: value.as("value") })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(conditions(workspaceId, from, until, spec.filters));
    return by === "none" ? query : query.groupBy(sql`1`).orderBy(isTimeDimension(by) ? sql`1` : sql`2 desc`);
  };

  const length = daysBetween(spec.from, spec.to);
  const from = new Date(spec.from);
  // cut the previous period at the same time of day, otherwise today always looks bad
  const until = new Date(Math.min(Date.parse(addDays(spec.to, 1)), now.getTime()));
  const back = (date: Date) => new Date(date.getTime() - length * 86_400_000);

  const compare = spec.compare && await hasRecordsFrom(db, back(from));
  const [rows, total, previousRows, previousTotal] = await Promise.all([
    select(from, until, spec.by),
    select(from, until, "none"),
    compare ? select(back(from), back(until), spec.by) : null,
    compare ? select(back(from), back(until), "none") : null,
  ]);

  return {
    spec,
    rows: isTimeDimension(spec.by)
      ? fillGaps(spec, rows, previousRows, toIsoDate(now))
      : rows.map((r) => labelled(spec.by, r, previousRows)),
    total: total[0]?.value ?? 0,
    previousTotal: previousTotal ? previousTotal[0]?.value ?? 0 : null,
  };
}

// don't compare with a period we only have half the data for
async function hasRecordsFrom(db: Db, date: Date) {
  const [{ first }] = await db.select({ first: min(orders.createdAt) }).from(orders).where(isNull(orders.workspaceId));
  return first !== null && toIsoDate(first) <= toIsoDate(date);
}

type Raw = { key: string; value: number };

function labelled(by: Dimension, row: Raw, previous: Raw[] | null): MetricRow {
  return {
    ...row,
    label: by === "none" ? "Total" : LABELS[by]?.[row.key] ?? row.key,
    ...(previous && { previous: previous.find((p) => p.key === row.key)?.value ?? 0 }),
  };
}

// days with no sales still need a 0
function fillGaps(spec: MetricSpec, rows: Raw[], previous: Raw[] | null, today: string): MetricRow[] {
  const values = new Map(rows.map((r) => [r.key, r.value]));
  const last = spec.to < today ? spec.to : today;
  const keys: string[] = [];
  for (let key = startOf(spec.by, spec.from); key <= last; key = step(spec.by, key)) keys.push(key);

  const before = new Map(previous?.map((r) => [r.key, r.value]));
  const length = daysBetween(spec.from, spec.to);
  return keys.map((key) => ({
    key, label: key, value: values.get(key) ?? 0,
    // weeks and months don't line up 1:1
    ...(previous && spec.by === "day" && { previous: before.get(addDays(key, -length)) ?? 0 }),
  }));
}

function startOf(by: Dimension, iso: string) {
  if (by === "month") return `${iso.slice(0, 7)}-01`;
  if (by === "week") return addDays(iso, -((new Date(iso).getUTCDay() + 6) % 7));
  return iso;
}

function step(by: Dimension, iso: string) {
  if (by === "day") return addDays(iso, 1);
  if (by === "week") return addDays(iso, 7);
  const date = new Date(iso);
  return toIsoDate(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)));
}

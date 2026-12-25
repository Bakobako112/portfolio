import { beforeAll, describe, expect, it } from "vitest";
import { generateDay, seedBaseline } from "@/db/seed";
import type { Db } from "@/db/types";
import { runMetric } from "@/features/metrics/query";
import { metricSpecSchema, toIsoDate, type MetricSpec } from "@/features/metrics/spec";
import { placeOrder } from "@/features/store/orders";
import { createTestDb, createWorkspace } from "./db";

// midday, so today is half done
const now = new Date(`${toIsoDate(new Date())}T18:00:00Z`);
const DAY = 86_400_000;
const iso = (daysAgo: number) => toIsoDate(new Date(now.getTime() - daysAgo * DAY));
const spec = (s: Partial<MetricSpec>): MetricSpec =>
  metricSpecSchema.parse({ measure: "revenue", by: "none", from: iso(29), to: iso(0), ...s });

let db: Db;
let ws: string;
beforeAll(async () => {
  db = await createTestDb(now);
  ws = await createWorkspace(db);
});

// same numbers without SQL
function expected(from: number, to: number, until = now.getTime()) {
  const today = Math.floor(now.getTime() / DAY);
  const orders = [];
  for (let d = today - from; d <= today - to; d++) orders.push(...generateDay(d));
  return orders.filter((o) => o.createdAt.getTime() < until);
}

describe("runMetric", () => {
  it("matches totals computed directly from the seed data", async () => {
    const orders = expected(29, 0);
    const revenue = orders.reduce((s, o) => s + o.totalCents, 0);
    expect((await runMetric(db, ws, spec({}), now)).total).toBe(revenue);
    expect((await runMetric(db, ws, spec({ measure: "orders" }), now)).total).toBe(orders.length);
    expect((await runMetric(db, ws, spec({ measure: "average_order" }), now)).total).toBeCloseTo(revenue / orders.length, 6);
  });

  it("breaks a total down without losing any of it", async () => {
    for (const by of ["day", "week", "month", "product", "kind", "region", "channel"] as const) {
      const { rows, total } = await runMetric(db, ws, spec({ by }), now);
      expect(rows.reduce((s, r) => s + r.value, 0), by).toBe(total);
    }
  });

  it("returns every day, in order, and stops at today", async () => {
    const { rows } = await runMetric(db, ws, spec({ by: "day", to: iso(-3) }), now);
    expect(rows).toHaveLength(30);
    expect(rows[0].key).toBe(iso(29));
    expect(rows.at(-1)?.key).toBe(iso(0));
  });

  it("compares part of today with the same part of the earlier day", async () => {
    const result = await runMetric(db, ws, spec({ from: iso(0), compare: true }), now);
    const yesterday = expected(1, 1, now.getTime() - DAY).reduce((s, o) => s + o.totalCents, 0);
    expect(result.previousTotal).toBe(yesterday);
  });

  it("does not compare with a period that starts before the records do", async () => {
    const result = await runMetric(db, ws, spec({ by: "region", from: iso(299), compare: true }), now);
    expect(result.previousTotal).toBeNull();
    expect(result.rows[0].previous).toBeUndefined();
  });

  it("applies filters", async () => {
    const { rows } = await runMetric(db, ws, spec({ by: "region", filters: { channel: "stall" } }), now);
    expect(rows.map((r) => r.key)).toEqual(["west"]);
  });

  it("shows a visitor their own orders and hides them from others", async () => {
    const other = await createWorkspace(db);
    const later = new Date(Date.now() + 1000);
    const range = { from: toIsoDate(later), to: toIsoDate(later), measure: "revenue" as const };
    const before = await runMetric(db, ws, spec(range), later);
    await placeOrder(db, { workspaceId: ws, region: "west", idempotencyKey: crypto.randomUUID(), lines: [{ productId: "sanjo", quantity: 1 }] });
    expect((await runMetric(db, ws, spec(range), later)).total).toBe(before.total + 6400);
    expect((await runMetric(db, other, spec(range), later)).total).toBe(before.total);
  });
});

describe("the spec", () => {
  it("rejects impossible ranges and unknown values", () => {
    expect(metricSpecSchema.safeParse({ measure: "revenue", by: "none", from: iso(0), to: iso(5) }).success).toBe(false);
    expect(metricSpecSchema.safeParse({ measure: "revenue", by: "none", from: "2026-02-30", to: "2026-03-01" }).success).toBe(false);
    expect(metricSpecSchema.safeParse({ measure: "profit", by: "none", from: iso(5), to: iso(0) }).success).toBe(false);
  });
});

describe("the seed", () => {
  it("adds nothing when run twice, and only the missing days when extended", async () => {
    expect(await seedBaseline(db, { now })).toBe(0);
    const added = await seedBaseline(db, { now, horizonDays: 4 });
    const today = Math.floor(now.getTime() / DAY);
    expect(added).toBe(generateDay(today + 3).length + generateDay(today + 4).length);
  });
});

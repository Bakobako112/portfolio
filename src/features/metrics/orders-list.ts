import { and, asc, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { orderItems, orders } from "@/db/schema";
import type { Db } from "@/db/types";
import type { Channel, Region } from "@/lib/catalog";
import { visibleTo } from "./query";
import type { Sort, View } from "./view";

export const PAGE_SIZE = 10;
const ORDER_BY: Record<Sort, ReturnType<typeof asc>> = {
  newest: desc(orders.createdAt), oldest: asc(orders.createdAt),
  largest: desc(orders.totalCents), smallest: asc(orders.totalCents),
};

export async function listOrders(db: Db, workspaceId: string, view: View, from: string, now = new Date()) {
  const where = and(
    visibleTo(workspaceId), gte(orders.createdAt, new Date(from)), lt(orders.createdAt, now),
    view.region ? eq(orders.region, view.region) : undefined,
    view.channel ? eq(orders.channel, view.channel) : undefined,
  );
  const [[{ total }], rows] = await Promise.all([
    db.select({ total: count() }).from(orders).where(where),
    db.select({
      id: orders.id, createdAt: orders.createdAt, region: orders.region, channel: orders.channel,
      totalCents: orders.totalCents, mine: sql<boolean>`${orders.workspaceId} is not null`,
      units: sql<number>`(select sum(${orderItems.quantity}) from ${orderItems} where ${orderItems.orderId} = ${orders.id})`.mapWith(Number),
    }).from(orders).where(where)
      .orderBy(ORDER_BY[view.sort], asc(orders.id)).limit(PAGE_SIZE).offset((view.page - 1) * PAGE_SIZE),
  ]);
  return { total, rows: rows.map((r) => ({ ...r, region: r.region as Region, channel: r.channel as Channel })) };
}

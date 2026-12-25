import { isNull, max, sql } from "drizzle-orm";
import { CHANNELS, PRODUCTS, REGIONS, type Channel, type Product, type Region } from "@/lib/catalog";
import { createRng } from "@/lib/rng";
import { orderItems, orders, products } from "./schema";
import type { Db } from "./types";

const DAY = 86_400_000;
const HISTORY_DAYS = 400;

const REGION_WEIGHT: Record<Region, number> = { west: 34, midwest: 16, south: 20, northeast: 22, canada: 8 };
const CHANNEL_WEIGHT: Record<Channel, number> = { online: 62, stall: 28, wholesale: 10 };
const SEASON = [0.45, 0.55, 1.05, 1.35, 1.4, 1.3, 1.45, 1.35, 0.95, 0.7, 0.75, 1.1];

// same day in, same orders out
export function generateDay(dayIndex: number) {
  const rng = createRng(dayIndex * 7919);
  const start = new Date(dayIndex * DAY);
  const weekend = [0, 6].includes(start.getUTCDay());
  const weather = 0.6 + rng.next() * 0.8;
  const count = Math.max(1, Math.round(7.5 * SEASON[start.getUTCMonth()] * (weekend ? 1.45 : 0.9) * weather));

  return Array.from({ length: count }, () => {
    const channel = rng.weighted(CHANNELS.map((c) => [c, c === "stall" && weekend ? 50 : CHANNEL_WEIGHT[c]] as const));
    const region = channel === "stall" ? "west" : rng.weighted(REGIONS.map((r) => [r, REGION_WEIGHT[r]] as const));
    const lines = new Map<string, { product: Product; quantity: number }>();
    for (let i = rng.weighted([[1, 60], [2, 28], [3, 12]] as const); i > 0; i--) {
      const product = rng.weighted(PRODUCTS.map((p) => [p as Product, p.popularity] as const));
      const quantity = channel === "wholesale" ? rng.int(3, 8) : rng.weighted([[1, 85], [2, 15]] as const);
      lines.set(product.id, { product, quantity });
    }
    const items = [...lines.values()].map(({ product, quantity }) => ({
      productId: product.id, quantity, unitCents: product.priceCents,
    }));
    return {
      id: rng.uuid(), region, channel,
      createdAt: new Date(start.getTime() + rng.int(14 * 60, 24 * 60 - 1) * 60_000),
      totalCents: items.reduce((sum, i) => sum + i.quantity * i.unitCents, 0),
      items,
    };
  });
}

// seeds into the future too so the deployed demo doesn't go stale
export async function seedBaseline(db: Db, { now = new Date(), horizonDays = 2 } = {}) {
  await db.insert(products)
    .values(PRODUCTS.map(({ id, name, kind, priceCents }) => ({ id, name, kind, priceCents })))
    .onConflictDoUpdate({
      target: products.id,
      set: { name: sql`excluded.name`, kind: sql`excluded.kind`, priceCents: sql`excluded.price_cents` },
    });

  const today = Math.floor(now.getTime() / DAY);
  const [{ last }] = await db.select({ last: max(orders.createdAt) }).from(orders).where(isNull(orders.workspaceId));
  const first = last ? Math.floor(last.getTime() / DAY) + 1 : today - HISTORY_DAYS;

  const generated = [];
  for (let day = first; day <= today + horizonDays; day++) generated.push(...generateDay(day));

  for (let i = 0; i < generated.length; i += 1000) {
    const batch = generated.slice(i, i + 1000);
    await db.transaction(async (tx) => {
      await tx.insert(orders).values(batch.map(({ id, region, channel, createdAt, totalCents }) => ({ id, region, channel, createdAt, totalCents })));
      await tx.insert(orderItems).values(batch.flatMap((o) => o.items.map((item) => ({ orderId: o.id, ...item }))));
    });
  }
  return generated.length;
}

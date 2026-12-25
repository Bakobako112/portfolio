import { and, eq, gte, sql } from "drizzle-orm";
import { cards, cartItems, events, inventory, orderItems, orders, products } from "@/db/schema";
import type { Db } from "@/db/types";
import { nextPosition } from "@/features/board/board";
import { getProduct, type Region } from "@/lib/catalog";

export type OrderLine = { productId: string; quantity: number };

export class OutOfStockError extends Error {
  constructor(readonly productId: string, readonly onHand: number) {
    super(`Only ${onHand} of ${productId} in stock`);
  }
}

type PlaceOrder = {
  workspaceId: string;
  lines: OrderLine[];
  region: Region;
  idempotencyKey: string;
};

export async function placeOrder(db: Db, { workspaceId, lines, region, idempotencyKey }: PlaceOrder) {
  if (lines.length === 0) throw new Error("An order needs at least one line");

  return db.transaction(async (tx) => {
    const [order] = await tx.insert(orders)
      .values({ workspaceId, region, channel: "online", totalCents: 0, idempotencyKey })
      .onConflictDoNothing({ target: [orders.workspaceId, orders.idempotencyKey] })
      .returning({ id: orders.id });
    if (!order) {
      const [existing] = await tx.select({ id: orders.id }).from(orders)
        .where(and(eq(orders.workspaceId, workspaceId), eq(orders.idempotencyKey, idempotencyKey)));
      return { orderId: existing.id, repeated: true };
    }

    let totalCents = 0;
    // always lock in the same order, avoids deadlocks
    for (const line of [...lines].sort((a, b) => a.productId.localeCompare(b.productId))) {
      const stockRow = and(eq(inventory.workspaceId, workspaceId), eq(inventory.productId, line.productId));
      // check + decrement in one query so we can't oversell
      const [stock] = await tx.update(inventory)
        .set({ onHand: sql`${inventory.onHand} - ${line.quantity}` })
        .where(and(stockRow, gte(inventory.onHand, line.quantity)))
        .returning({ onHand: inventory.onHand });
      if (!stock) {
        const [current] = await tx.select({ onHand: inventory.onHand }).from(inventory).where(stockRow);
        throw new OutOfStockError(line.productId, current?.onHand ?? 0);
      }

      // never trust the price from the client
      const [{ priceCents }] = await tx.select({ priceCents: products.priceCents }).from(products)
        .where(eq(products.id, line.productId));
      totalCents += priceCents * line.quantity;
      await tx.insert(orderItems).values({ orderId: order.id, ...line, unitCents: priceCents });
      await raiseRestockCard(tx, workspaceId, line.productId, stock.onHand);
    }

    await tx.update(orders).set({ totalCents }).where(eq(orders.id, order.id));
    await tx.insert(events).values({
      workspaceId,
      payload: {
        type: "order.placed", orderId: order.id, totalCents,
        units: lines.reduce((sum, l) => sum + l.quantity, 0),
      },
    });
    return { orderId: order.id, repeated: false };
  });
}

async function raiseRestockCard(tx: Db, workspaceId: string, productId: string, onHand: number) {
  const product = getProduct(productId);
  if (!product || onHand > product.stock.reorderAt) return;
  // unique index = max one open card per product
  const created = await tx.insert(cards).values({
    workspaceId, column: "todo", position: nextPosition(workspaceId, "todo"), label: "stock", productId,
    title: `Restock ${product.name}`,
    notes: `Stock fell to ${onHand}. Reorder ${product.stock.reorderQty}. Moving this card to Done receives the delivery.`,
  }).onConflictDoNothing().returning({ id: cards.id });
  if (created.length > 0) {
    await tx.insert(events).values({ workspaceId, payload: { type: "stock.low", productId, onHand } });
  }
}

export async function checkoutCart(db: Db, input: Omit<PlaceOrder, "lines">) {
  return db.transaction(async (tx) => {
    const lines = await tx.delete(cartItems).where(eq(cartItems.workspaceId, input.workspaceId))
      .returning({ productId: cartItems.productId, quantity: cartItems.quantity });
    if (lines.length === 0) {
      // double submit, cart's already gone
      const [existing] = await tx.select({ id: orders.id }).from(orders)
        .where(and(eq(orders.workspaceId, input.workspaceId), eq(orders.idempotencyKey, input.idempotencyKey)));
      return existing ? { orderId: existing.id, repeated: true } : null;
    }
    return placeOrder(tx, { ...input, lines });
  });
}

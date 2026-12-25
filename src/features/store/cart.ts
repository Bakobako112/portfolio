import { and, eq, sql } from "drizzle-orm";
import { cartItems, inventory } from "@/db/schema";
import type { Db } from "@/db/types";
import { getProduct } from "@/lib/catalog";
import { MAX_PER_LINE, type CartLine } from "./cart-totals";

export async function getCart(db: Db, workspaceId: string): Promise<CartLine[]> {
  const rows = await db.select({ productId: cartItems.productId, quantity: cartItems.quantity, onHand: inventory.onHand })
    .from(cartItems)
    .innerJoin(inventory, and(eq(inventory.workspaceId, cartItems.workspaceId), eq(inventory.productId, cartItems.productId)))
    .where(eq(cartItems.workspaceId, workspaceId))
    .orderBy(cartItems.productId);
  return rows.flatMap(({ productId, ...row }) => {
    const product = getProduct(productId);
    return product ? [{ product, ...row }] : [];
  });
}

export async function addToCart(db: Db, workspaceId: string, productId: string) {
  await db.insert(cartItems).values({ workspaceId, productId, quantity: 1 }).onConflictDoUpdate({
    target: [cartItems.workspaceId, cartItems.productId],
    set: { quantity: sql`least(${cartItems.quantity} + 1, ${MAX_PER_LINE})` },
  });
}

export async function setQuantity(db: Db, workspaceId: string, productId: string, quantity: number) {
  const line = and(eq(cartItems.workspaceId, workspaceId), eq(cartItems.productId, productId));
  if (quantity <= 0) await db.delete(cartItems).where(line);
  else await db.update(cartItems).set({ quantity: Math.min(quantity, MAX_PER_LINE) }).where(line);
}

export async function getStock(db: Db, workspaceId: string): Promise<Record<string, number>> {
  const rows = await db.select().from(inventory).where(eq(inventory.workspaceId, workspaceId));
  return Object.fromEntries(rows.map((r) => [r.productId, r.onHand]));
}

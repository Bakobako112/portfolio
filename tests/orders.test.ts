import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { cards, events, inventory, orders } from "@/db/schema";
import type { Db } from "@/db/types";
import { listCards, moveCard } from "@/features/board/board";
import { addToCart, getCart, getStock, setQuantity } from "@/features/store/cart";
import { checkoutCart, OutOfStockError, placeOrder } from "@/features/store/orders";
import { createTestDb, createWorkspace } from "./db";

let db: Db;
beforeAll(async () => { db = await createTestDb(); });

const order = (workspaceId: string, productId: string, quantity = 1, idempotencyKey: string = crypto.randomUUID()) =>
  placeOrder(db, { workspaceId, region: "west", idempotencyKey, lines: [{ productId, quantity }] });
const openRestock = async (ws: string, productId: string) =>
  (await listCards(db, ws)).filter((c) => c.productId === productId && !c.received);

describe("placing an order", () => {
  it("takes stock, prices from the database and logs the event", async () => {
    const ws = await createWorkspace(db);
    const { orderId } = await order(ws, "paperboy", 2);
    const [row] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(row.totalCents).toBe(4800);
    expect((await getStock(db, ws)).paperboy).toBe(16);
    const log = await db.select().from(events).where(eq(events.workspaceId, ws));
    expect(log.map((e) => e.payload.type)).toEqual(["order.placed"]);
  });

  it("returns the first order when the same form is submitted twice", async () => {
    const ws = await createWorkspace(db);
    const key = crypto.randomUUID();
    const [a, b] = await Promise.all([order(ws, "skiff", 1, key), order(ws, "skiff", 1, key)]);
    expect(a.orderId).toBe(b.orderId);
    expect((await getStock(db, ws)).skiff).toBe(25);
  });

  it("never oversells when orders race for the last items", async () => {
    const ws = await createWorkspace(db);
    const results = await Promise.allSettled(Array.from({ length: 7 }, () => order(ws, "razorbill")));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(4);
    const failed = results.filter((r) => r.status === "rejected");
    expect(failed.every((r) => r.reason instanceof OutOfStockError)).toBe(true);
    expect((await getStock(db, ws)).razorbill).toBe(0);
  });

  it("rolls everything back when one line is out of stock", async () => {
    const ws = await createWorkspace(db);
    await expect(placeOrder(db, {
      workspaceId: ws, region: "west", idempotencyKey: crypto.randomUUID(),
      lines: [{ productId: "kestrel", quantity: 1 }, { productId: "razorbill", quantity: 5 }],
    })).rejects.toBeInstanceOf(OutOfStockError);
    expect((await getStock(db, ws)).kestrel).toBe(5);
    expect(await db.select().from(orders).where(eq(orders.workspaceId, ws))).toHaveLength(0);
    expect(await openRestock(ws, "kestrel")).toHaveLength(0);
  });

  it("does not touch another visitor's stock", async () => {
    const [a, b] = [await createWorkspace(db), await createWorkspace(db)];
    await order(a, "kestrel");
    expect((await getStock(db, b)).kestrel).toBe(5);
  });
});

describe("restocking", () => {
  it("raises one card at the reorder point, and receives stock once", async () => {
    const ws = await createWorkspace(db);
    await order(ws, "kestrel");
    await order(ws, "kestrel");
    const [card, ...others] = await openRestock(ws, "kestrel");
    expect(others).toHaveLength(0);

    const move = (column: "done" | "todo") => moveCard(db, ws, { cardId: card.id, column, beforeId: null });
    expect(await move("done")).toEqual({ ok: true, received: { productId: "kestrel", quantity: 12 } });
    await move("todo");
    expect(await move("done")).toEqual({ ok: true });
    expect((await getStock(db, ws)).kestrel).toBe(15);
  });

  it("can raise a new card after the last one was received", async () => {
    const ws = await createWorkspace(db);
    await order(ws, "kestrel", 5);
    const [first] = await openRestock(ws, "kestrel");
    await moveCard(db, ws, { cardId: first.id, column: "done", beforeId: null });
    await order(ws, "kestrel", 9);
    expect(await openRestock(ws, "kestrel")).toHaveLength(1);
    expect(await db.select().from(cards).where(and(eq(cards.workspaceId, ws), eq(cards.productId, "kestrel")))).toHaveLength(2);
  });
});

describe("cart", () => {
  it("adds, caps, updates and removes lines", async () => {
    const ws = await createWorkspace(db);
    await addToCart(db, ws, "tail");
    await addToCart(db, ws, "tail");
    expect((await getCart(db, ws))[0].quantity).toBe(2);
    await setQuantity(db, ws, "tail", 99);
    expect((await getCart(db, ws))[0].quantity).toBe(20);
    await setQuantity(db, ws, "tail", 0);
    expect(await getCart(db, ws)).toHaveLength(0);
  });

  it("keeps the cart when checkout fails, and empties it when it succeeds", async () => {
    const ws = await createWorkspace(db);
    const checkout = (key: string) => checkoutCart(db, { workspaceId: ws, region: "south", idempotencyKey: key });
    await addToCart(db, ws, "heron");
    await setQuantity(db, ws, "heron", 9);
    await expect(checkout(crypto.randomUUID())).rejects.toBeInstanceOf(OutOfStockError);
    expect(await getCart(db, ws)).toHaveLength(1);

    await setQuantity(db, ws, "heron", 2);
    const key = crypto.randomUUID();
    const first = await checkout(key);
    expect(await getCart(db, ws)).toHaveLength(0);
    expect((await checkout(key))?.orderId).toBe(first?.orderId);
    expect(await checkout(crypto.randomUUID())).toBeNull();
    const [stock] = await db.select().from(inventory).where(and(eq(inventory.workspaceId, ws), eq(inventory.productId, "heron")));
    expect(stock.onHand).toBe(4);
  });
});

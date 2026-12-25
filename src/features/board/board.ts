import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { cards, COLUMNS, events, inventory, type ColumnId } from "@/db/schema";
import type { Db } from "@/db/types";
import { getProduct } from "@/lib/catalog";
import { positionBetween, STEP } from "./position";

export const LABELS = ["stock", "shop", "stall", "wholesale"] as const;
export type Label = (typeof LABELS)[number];

export type BoardCard = {
  id: string;
  column: ColumnId;
  position: number;
  title: string;
  notes: string;
  label: Label;
  productId: string | null;
  received: boolean;
};

export const cardInput = z.object({
  title: z.string().trim().min(1, "Give the card a title.").max(120, "Keep the title under 120 characters."),
  notes: z.string().trim().max(1000, "Keep notes under 1,000 characters.").default(""),
  label: z.enum(LABELS),
});

export const moveInput = z.object({
  cardId: z.uuid(),
  column: z.enum(COLUMNS),
  beforeId: z.uuid().nullable(),
});
export type MoveInput = z.infer<typeof moveInput>;

export async function listCards(db: Db, workspaceId: string): Promise<BoardCard[]> {
  const rows = await db.select().from(cards).where(eq(cards.workspaceId, workspaceId)).orderBy(asc(cards.position));
  return rows.map((c) => ({
    id: c.id, column: c.column, position: c.position, title: c.title, notes: c.notes,
    label: c.label as Label, productId: c.productId, received: c.receivedAt !== null,
  }));
}

export async function createCard(db: Db, workspaceId: string, column: ColumnId, input: z.infer<typeof cardInput>) {
  const [card] = await db.insert(cards)
    .values({ workspaceId, column, ...input, position: nextPosition(workspaceId, column) })
    .returning({ id: cards.id });
  return card.id;
}

export function nextPosition(workspaceId: string, column: ColumnId) {
  return sql<number>`(select coalesce(max(${cards.position}), 0) + ${STEP}::float8 from ${cards}
    where ${cards.workspaceId} = ${workspaceId} and ${cards.column} = ${column})`;
}

export async function updateCard(db: Db, workspaceId: string, cardId: string, input: z.infer<typeof cardInput>) {
  await db.update(cards).set(input).where(and(eq(cards.id, cardId), eq(cards.workspaceId, workspaceId)));
}

export async function deleteCard(db: Db, workspaceId: string, cardId: string) {
  await db.delete(cards).where(and(eq(cards.id, cardId), eq(cards.workspaceId, workspaceId)));
}

export type MoveResult = { ok: true; received?: { productId: string; quantity: number } } | { ok: false };

// received_at makes sure a delivery only counts once
export async function moveCard(db: Db, workspaceId: string, move: MoveInput): Promise<MoveResult> {
  return db.transaction(async (tx) => {
    const inWorkspace = eq(cards.workspaceId, workspaceId);
    // lock so two moves don't read the same order
    const all = await tx.select().from(cards).where(inWorkspace).orderBy(asc(cards.position), asc(cards.id)).for("update");
    const card = all.find((c) => c.id === move.cardId);
    if (!card) return { ok: false };

    const siblings = all.filter((c) => c.column === move.column && c.id !== card.id);
    const found = move.beforeId ? siblings.findIndex((c) => c.id === move.beforeId) : -1;
    const index = found === -1 ? siblings.length : found;

    let position = positionBetween(siblings[index - 1]?.position ?? null, siblings[index]?.position ?? null);
    if (position === null) {
      for (const [i, sibling] of siblings.entries()) {
        await tx.update(cards).set({ position: (i < index ? i + 1 : i + 2) * STEP }).where(eq(cards.id, sibling.id));
      }
      position = (index + 1) * STEP;
    }
    await tx.update(cards).set({ column: move.column, position }).where(eq(cards.id, card.id));

    const product = card.productId ? getProduct(card.productId) : undefined;
    if (move.column !== "done" || !product || card.receivedAt) return { ok: true };

    const claimed = await tx.update(cards).set({ receivedAt: new Date() })
      .where(and(eq(cards.id, card.id), isNull(cards.receivedAt))).returning({ id: cards.id });
    if (claimed.length === 0) return { ok: true };

    const quantity = product.stock.reorderQty;
    const [stock] = await tx.update(inventory)
      .set({ onHand: sql`${inventory.onHand} + ${quantity}` })
      .where(and(eq(inventory.workspaceId, workspaceId), eq(inventory.productId, product.id)))
      .returning({ onHand: inventory.onHand });
    await tx.insert(events).values({
      workspaceId, payload: { type: "stock.received", productId: product.id, quantity, onHand: stock.onHand },
    });
    return { ok: true, received: { productId: product.id, quantity } };
  });
}

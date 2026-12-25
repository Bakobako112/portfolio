import { eq, lt, sql } from "drizzle-orm";
import { cards, inventory, workspaces, type ColumnId } from "@/db/schema";
import type { Db } from "@/db/types";
import type { Label } from "@/features/board/board";
import { STEP } from "@/features/board/position";
import { PRODUCTS } from "./catalog";

const STARTER_CARDS: { column: ColumnId; label: Label; title: string; notes?: string }[] = [
  { column: "todo", label: "shop", title: "Photograph the Heron on a grey day", notes: "The pale sail disappears against blue sky. Aim for flat cloud and wind under 10 mph." },
  { column: "todo", label: "shop", title: "Write a wind guide for the Skiff page" },
  { column: "todo", label: "stall", title: "Book the north beach pitch for spring" },
  { column: "doing", label: "wholesale", title: "Quote 24 Paperboys for the lakeside shop", notes: "They want delivery before the school holidays." },
  { column: "doing", label: "stall", title: "Mend the stall banner" },
  { column: "waiting", label: "shop", title: "Yellow and teal ripstop delivery", notes: "Supplier says it left the warehouse." },
  { column: "done", label: "shop", title: "Test-fly the new Razorbill frames" },
];

const IDLE_DAYS = 7;

export async function provisionWorkspace(db: Db, id: string) {
  const created = await db.transaction(async (tx) => {
    const inserted = await tx.insert(workspaces).values({ id }).onConflictDoNothing().returning({ id: workspaces.id });
    if (inserted.length === 0) return false;
    await fillWorkspace(tx, id);
    return true;
  });

  if (created) {
    // clean up old demo data here, saves having a cron
    await db.delete(workspaces).where(lt(workspaces.lastSeenAt, sql`now() - ${`${IDLE_DAYS} days`}::interval`));
  } else {
    await db.update(workspaces).set({ lastSeenAt: sql`now()` })
      .where(sql`${workspaces.id} = ${id} and ${workspaces.lastSeenAt} < now() - interval '1 hour'`);
  }
}

export async function resetWorkspace(db: Db, id: string) {
  await db.transaction(async (tx) => {
    await tx.delete(workspaces).where(eq(workspaces.id, id));
    await tx.insert(workspaces).values({ id });
    await fillWorkspace(tx, id);
  });
}

async function fillWorkspace(tx: Db, workspaceId: string) {
  await tx.insert(inventory).values(PRODUCTS.map((p) => ({ workspaceId, productId: p.id, onHand: p.stock.start })));
  await tx.insert(cards).values(STARTER_CARDS.map((card, i) => ({ workspaceId, position: (i + 1) * STEP, ...card })));
}

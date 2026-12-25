import { beforeAll, describe, expect, it } from "vitest";
import { cards } from "@/db/schema";
import type { Db } from "@/db/types";
import { createCard, deleteCard, listCards, moveCard, updateCard } from "@/features/board/board";
import { positionBetween, STEP } from "@/features/board/position";
import { createTestDb, createWorkspace } from "./db";

let db: Db;
beforeAll(async () => { db = await createTestDb(); });

const titles = async (ws: string, column: string) =>
  (await listCards(db, ws)).filter((c) => c.column === column).map((c) => c.title);

describe("positionBetween", () => {
  it("handles empty columns, both ends and the middle", () => {
    expect(positionBetween(null, null)).toBe(STEP);
    expect(positionBetween(null, 100)).toBe(100 - STEP);
    expect(positionBetween(100, null)).toBe(100 + STEP);
    expect(positionBetween(100, 200)).toBe(150);
  });
  it("gives up when there is no room left", () => {
    expect(positionBetween(1, 1 + 1e-9)).toBeNull();
  });
});

describe("moving cards", () => {
  it("places a card before its new neighbour, or at the end", async () => {
    const ws = await createWorkspace(db);
    const make = (title: string) => createCard(db, ws, "waiting", { title, notes: "", label: "shop" });
    const [a, , c] = [await make("A"), await make("B"), await make("C")];
    await moveCard(db, ws, { cardId: c, column: "waiting", beforeId: a });
    expect((await titles(ws, "waiting")).slice(1)).toEqual(["C", "A", "B"]);
    await moveCard(db, ws, { cardId: c, column: "done", beforeId: null });
    expect((await titles(ws, "done")).at(-1)).toBe("C");
  });

  it("renumbers a column that has run out of room", async () => {
    const ws = await createWorkspace(db);
    const row = (title: string, position: number) =>
      ({ workspaceId: ws, column: "waiting" as const, label: "shop", title, position });
    const [, , moving] = await db.insert(cards)
      .values([row("A", 9000), row("B", 9000 + 1e-9), row("M", 9999)]).returning();
    const b = (await listCards(db, ws)).find((c) => c.title === "B")!;
    await moveCard(db, ws, { cardId: moving.id, column: "waiting", beforeId: b.id });
    expect((await titles(ws, "waiting")).slice(1)).toEqual(["A", "M", "B"]);
  });

  it("ignores cards that belong to someone else", async () => {
    const [mine, theirs] = [await createWorkspace(db), await createWorkspace(db)];
    const [card] = await listCards(db, theirs);
    expect(await moveCard(db, mine, { cardId: card.id, column: "done", beforeId: null })).toEqual({ ok: false });
    await updateCard(db, mine, card.id, { title: "Changed", notes: "", label: "shop" });
    await deleteCard(db, mine, card.id);
    expect((await listCards(db, theirs)).find((c) => c.id === card.id)?.title).toBe(card.title);
  });
});

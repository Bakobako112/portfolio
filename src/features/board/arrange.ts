import type { ColumnId } from "@/db/schema";
import type { BoardCard, MoveInput } from "./board";

export const COLUMN_LABEL: Record<ColumnId, string> = {
  todo: "To do", doing: "In progress", waiting: "Waiting", done: "Done",
};
export const COLUMN_IDS = Object.keys(COLUMN_LABEL) as ColumnId[];

export function applyMove(cards: BoardCard[], { cardId, column, beforeId }: MoveInput): BoardCard[] {
  const card = cards.find((c) => c.id === cardId);
  if (!card || beforeId === cardId) return cards;
  const rest = cards.filter((c) => c.id !== cardId);
  const index = beforeId ? rest.findIndex((c) => c.id === beforeId) : -1;
  return rest.toSpliced(index === -1 ? rest.length : index, 0, { ...card, column });
}

export function describeMove(cards: BoardCard[], cardId: string): MoveInput {
  const { column } = cards.find((c) => c.id === cardId)!;
  const siblings = cards.filter((c) => c.column === column);
  return { cardId, column, beforeId: siblings[siblings.findIndex((c) => c.id === cardId) + 1]?.id ?? null };
}

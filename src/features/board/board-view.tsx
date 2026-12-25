"use client";

import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors,
  type Announcements, type DragEndEvent, type DragOverEvent, type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useOptimistic, useState, useTransition } from "react";
import { KiteArt } from "@/components/kite-art";
import type { ColumnId } from "@/db/schema";
import { getProduct } from "@/lib/catalog";
import { createCardAction, deleteCardAction, moveCardAction, updateCardAction } from "./actions";
import { applyMove, COLUMN_IDS, COLUMN_LABEL, describeMove } from "./arrange";
import type { BoardCard, Label, MoveInput } from "./board";
import { CardDialog, LABEL_COLOUR, LABEL_TEXT, type CardForm } from "./card-dialog";

type Change =
  | { type: "move"; move: MoveInput }
  | { type: "edit"; id: string; form: CardForm }
  | { type: "delete"; id: string }
  | { type: "create"; card: BoardCard };

function reduce(cards: BoardCard[], change: Change): BoardCard[] {
  if (change.type === "move") return applyMove(cards, change.move);
  if (change.type === "create") return [...cards, change.card];
  if (change.type === "delete") return cards.filter((c) => c.id !== change.id);
  return cards.map((c) => (c.id === change.id ? { ...c, ...change.form } : c));
}

export function BoardView({ cards: saved }: { cards: BoardCard[] }) {
  const [cards, apply] = useOptimistic(saved, reduce);
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState<BoardCard[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const shown = draft ?? cards;
  const inColumn = (column: ColumnId) => shown.filter((c) => c.column === column);
  const open = cards.find((c) => c.id === openId);
  const active = shown.find((c) => c.id === activeId);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // small delay so you can still scroll on a phone
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    // space = pick up, enter = open
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  function save(change: Change, action: () => Promise<{ ok: boolean; message?: string }>) {
    startTransition(async () => {
      apply(change);
      try {
        const result = await action();
        setMessage(result.message ?? "");
      } catch {
        setMessage("That change wasn't saved. Check your connection and try again.");
      }
    });
  }
  const move = (input: MoveInput) => save({ type: "move", move: input }, () => moveCardAction(input));

  const columnOf = (id: UniqueIdentifier): ColumnId | undefined =>
    COLUMN_IDS.find((c) => c === id) ?? shown.find((c) => c.id === id)?.column;

  function onDragOver({ active, over, activatorEvent }: DragOverEvent) {
    if (!over || active.id === over.id) return;
    const target = columnOf(over.id);
    if (!target) return;
    setDraft((current) => {
      const list = current ?? cards;
      const card = list.find((c) => c.id === active.id)!;
      if (over.id === target) return applyMove(list, { cardId: card.id, column: target, beforeId: null });
      const from = list.indexOf(card);
      const to = list.findIndex((c) => c.id === over.id);
      const sameColumn = card.column === target;
      const below = sameColumn ? from < to : !(activatorEvent instanceof KeyboardEvent)
        && active.rect.current.translated !== null && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
      const siblings = list.filter((c) => c.column === target && c.id !== card.id);
      const beforeId = below ? siblings[siblings.findIndex((c) => c.id === over.id) + 1]?.id ?? null : String(over.id);
      return applyMove(list, { cardId: card.id, column: target, beforeId });
    });
  }

  function onDragEnd({ active }: DragEndEvent) {
    const id = String(active.id);
    if (draft) {
      const input = describeMove(draft, id);
      const original = describeMove(cards, id);
      if (input.column !== original.column || input.beforeId !== original.beforeId) move(input);
    }
    setDraft(null);
    setActiveId(null);
  }

  const title = (id: UniqueIdentifier) => shown.find((c) => c.id === id)?.title ?? "Card";
  const place = (id: UniqueIdentifier) => {
    const column = columnOf(id);
    if (!column) return "";
    const list = inColumn(column);
    return `${COLUMN_LABEL[column]}, position ${list.findIndex((c) => c.id === id) + 1} of ${list.length}`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${title(active.id)}. It is in ${place(active.id)}.`,
    // skip this one, it talks over the last announcement
    onDragOver: ({ active, over }) => (over && over.id !== active.id
      ? `${title(active.id)} moved to ${over.id === columnOf(over.id) ? COLUMN_LABEL[columnOf(over.id)!] : place(over.id)}.` : undefined),
    onDragEnd: ({ active }) => `Dropped ${title(active.id)} in ${place(active.id)}.`,
    onDragCancel: ({ active }) => `Put ${title(active.id)} back.`,
  };

  return (
    <>
      <DndContext
        id="board" sensors={sensors} collisionDetection={closestCorners}
        accessibility={{ announcements, screenReaderInstructions: { draggable: "Press Space to pick up a card, the arrow keys to move it, and Space again to drop it. Press Enter to open it." } }}
        onDragStart={({ active }) => { setActiveId(String(active.id)); setDraft(cards); }}
        onDragOver={onDragOver} onDragEnd={onDragEnd}
        onDragCancel={() => { setDraft(null); setActiveId(null); }}
      >
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:snap-none" tabIndex={-1}>
          {COLUMN_IDS.map((column) => (
            <Column key={column} id={column} cards={inColumn(column)} onOpen={setOpenId}
              onCreate={(text) => save(
                { type: "create", card: { id: crypto.randomUUID(), column, position: Infinity, title: text, notes: "", label: "shop", productId: null, received: false } },
                () => createCardAction(column, text),
              )} />
          ))}
        </div>
        <DragOverlay>{active && <CardFace card={active} lifted />}</DragOverlay>
      </DndContext>

      <p role="status" className="fixed inset-x-4 bottom-4 z-20 mx-auto w-fit max-w-md rounded-lg bg-ink px-4 py-3 text-bg shadow-lg empty:hidden">{message}</p>

      {open && (
        <CardDialog
          key={open.id} card={open} onClose={() => setOpenId(null)}
          onSave={(form, column) => {
            const { id } = open;
            save({ type: "edit", id, form }, () => updateCardAction(id, form));
            if (column !== open.column) move({ cardId: id, column, beforeId: null });
          }}
          onDelete={() => save({ type: "delete", id: open.id }, () => deleteCardAction(open.id))}
        />
      )}
    </>
  );
}

function Column({ id, cards, onOpen, onCreate }: {
  id: ColumnId; cards: BoardCard[]; onOpen: (id: string) => void; onCreate: (title: string) => void;
}) {
  const { setNodeRef } = useDroppable({ id });
  const [adding, setAdding] = useState(false);
  return (
    <section ref={setNodeRef} aria-label={COLUMN_LABEL[id]} className="flex w-[82vw] max-w-80 shrink-0 snap-center flex-col rounded-xl bg-soft p-3 sm:w-72 lg:w-auto lg:max-w-none lg:min-w-0 lg:flex-1">
      <h2 className="heading flex justify-between px-1 pb-3 text-lg">{COLUMN_LABEL[id]}<span className="font-normal text-muted">{cards.length}</span></h2>
      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className="grid min-h-16 content-start gap-2">
          {cards.map((card) => <SortableCard key={card.id} card={card} onOpen={() => onOpen(card.id)} />)}
        </ul>
      </SortableContext>
      {adding ? (
        <form className="mt-2 grid gap-2" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const title = String(new FormData(form).get("title")).trim();
          if (!title) return;
          onCreate(title);
          form.reset();
        }}>
          <input name="title" aria-label={`New card in ${COLUMN_LABEL[id]}`} placeholder="What needs doing?" maxLength={120} autoFocus className="field w-full"
            onKeyDown={(e) => { if (e.key === "Escape") setAdding(false); }} />
          <div className="flex gap-2">
            <button className="btn btn-primary min-h-10">Add card</button>
            <button type="button" className="btn min-h-10 hover:bg-line" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-2 min-h-11 rounded-lg px-2 text-left text-muted hover:bg-line hover:text-ink">Add a card</button>
      )}
    </section>
  );
}

function SortableCard({ card, onOpen }: { card: BoardCard; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  return (
    <li>
      <div
        ref={setNodeRef} {...attributes} {...listeners} aria-roledescription="card you can move"
        style={{ transform: CSS.Translate.toString(transform), transition, touchAction: "manipulation" }}
        className={`rounded-lg select-none ${isDragging ? "opacity-35" : ""}`} onClick={onOpen}
        onKeyDown={(e) => { if (e.key === "Enter" && !isDragging) { e.preventDefault(); onOpen(); } else listeners?.onKeyDown?.(e); }}
      >
        <CardFace card={card} />
      </div>
    </li>
  );
}

function CardFace({ card, lifted = false }: { card: BoardCard; lifted?: boolean }) {
  const product = card.productId ? getProduct(card.productId) : undefined;
  return (
    <div className={`flex gap-3 rounded-lg bg-surface p-3 ${lifted ? "cursor-grabbing shadow-xl ring-2 ring-accent" : "hover:ring-1 hover:ring-line"}`}>
      <div className="min-w-0 flex-1">
        <p className="leading-snug font-medium wrap-anywhere">{card.title}</p>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
          <i className="size-2 rounded-full" style={{ background: LABEL_COLOUR[card.label as Label] }} />{LABEL_TEXT[card.label as Label]}
          {card.received && ", received"}
        </p>
      </div>
      {product && <KiteArt product={product} className="size-12 shrink-0" />}
    </div>
  );
}

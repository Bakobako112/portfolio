"use client";

import { useEffect, useRef } from "react";
import type { ColumnId } from "@/db/schema";
import { RIPSTOP } from "@/lib/catalog";
import { COLUMN_IDS, COLUMN_LABEL } from "./arrange";
import type { BoardCard, Label } from "./board";

export type CardForm = { title: string; notes: string; label: Label };

export const LABEL_TEXT: Record<Label, string> = { stock: "Stock", shop: "Shop", stall: "Beach stall", wholesale: "Wholesale" };
export const LABEL_COLOUR: Record<Label, string> = { stock: RIPSTOP.red, shop: RIPSTOP.teal, stall: RIPSTOP.yellow, wholesale: RIPSTOP.blue };

export function CardDialog({ card, onClose, onSave, onDelete }: {
  card: BoardCard; onClose: () => void; onSave: (form: CardForm, column: ColumnId) => void; onDelete: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    onSave({ title: data.title.trim(), notes: data.notes.trim(), label: data.label as Label }, data.column as ColumnId);
    onClose();
  }

  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }} aria-labelledby="card-heading"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/45">
      <form onSubmit={submit} className="grid gap-4 p-5 sm:p-6">
        <h2 id="card-heading" className="heading text-xl">Edit card</h2>
        <Field label="Title"><input name="title" defaultValue={card.title} required maxLength={120} pattern=".*\S.*" className="field w-full" /></Field>
        <Field label="Notes"><textarea name="notes" defaultValue={card.notes} maxLength={1000} rows={4} className="field w-full" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Column">
            <select name="column" defaultValue={card.column} className="field w-full">
              {COLUMN_IDS.map((c) => <option key={c} value={c}>{COLUMN_LABEL[c]}</option>)}
            </select>
          </Field>
          <Field label="Label">
            <select name="label" defaultValue={card.label} className="field w-full">
              {Object.entries(LABEL_TEXT).map(([v, text]) => <option key={v} value={v}>{text}</option>)}
            </select>
          </Field>
        </div>
        <div className="mt-1 flex flex-wrap gap-2">
          <button className="btn btn-primary">Save card</button>
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button type="button" className="btn ml-auto hover:bg-soft" onClick={() => { onDelete(); onClose(); }}>Delete</button>
        </div>
      </form>
    </dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-1 text-sm font-semibold">{label}<span className="text-base font-normal">{children}</span></label>;
}

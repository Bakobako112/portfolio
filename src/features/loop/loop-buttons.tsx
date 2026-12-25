"use client";

import { useState, useTransition } from "react";
import { finishRestockAction, placeTestOrderAction, type FormState } from "@/features/store/actions";

export function LoopButtons({ soldOut, canRestock, kiteName }: { soldOut: boolean; canRestock: boolean; kiteName: string }) {
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<"order" | "restock" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = (which: "order" | "restock", action: () => Promise<FormState>) => {
    setRunning(which);
    startTransition(async () => {
      try {
        setError((await action())?.error ?? null);
      } catch {
        setError("That didn't go through. Try again.");
      }
    });
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" disabled={pending || soldOut} onClick={() => run("order", placeTestOrderAction)}>
          {soldOut ? `${kiteName} is sold out` : pending && running === "order" ? "Placing order…" : "Place a test order"}
        </button>
        {canRestock && (
          <button type="button" className="btn btn-quiet" disabled={pending} onClick={() => run("restock", finishRestockAction)}>
            {pending && running === "restock" ? "Receiving…" : "Finish the restock card"}
          </button>
        )}
      </div>
      <p role="alert" className="mt-3 text-accent empty:hidden">{error}</p>
    </div>
  );
}

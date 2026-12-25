import type { Metadata } from "next";
import { Suspense } from "react";
import { listCards } from "@/features/board/board";
import { BoardView } from "@/features/board/board-view";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = {
  title: "Groundcrew, task board",
  description: "The task board for a small kite shop. Low stock files its own cards.",
};

export default function GroundcrewPage() {
  return (
    <div data-app="groundcrew" className="min-h-[calc(100dvh-3rem)] bg-bg text-ink">
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6">
        <h1 className="display text-3xl">Groundcrew</h1>
        <p className="mt-1 mb-6 max-w-prose text-muted">What needs doing at Updraft. When stock runs low the store files a card here, and moving that card to Done puts the delivery on sale.</p>
        <Suspense fallback={<p className="rounded-xl bg-soft p-5 text-muted">Laying out the cards…</p>}><Board /></Suspense>
      </main>
    </div>
  );
}

async function Board() {
  const { db, workspaceId } = await getWorkspace();
  return <BoardView cards={await listCards(db, workspaceId)} />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { MetricView } from "@/components/charts/metric-view";
import { describeRange, describeSpec } from "./describe";
import { readEvents, type AnalystMode, type AnalystTurn } from "./protocol";

const SUGGESTIONS = [
  "Which products sold best in the last 90 days?",
  "Show daily revenue at the beach stall this month",
  "How does average order compare by region?",
];

type Turn = AnalystTurn & { error?: string };
type Props = { mode: AnalystMode; conversation: { id: string; turns: AnalystTurn[] } | null };

export function AnalystPanel({ mode, conversation }: Props) {
  const [conversationId, setConversationId] = useState(conversation?.id ?? null);
  const [turns, setTurns] = useState<Turn[]>(conversation?.turns ?? []);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const request = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [turns]);

  async function ask(question: string) {
    if (busy || !question.trim()) return;
    const id = conversationId ?? crypto.randomUUID();
    const turnId = crypto.randomUUID();
    const controller = new AbortController();
    request.current = controller;
    setConversationId(id);
    setDraft("");
    setBusy(true);
    setTurns((all) => [...all, { id: turnId, question, answer: "", results: [] }]);
    const update = (change: (turn: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === turnId ? change(t) : t)));

    try {
      const response = await fetch("/api/analyst", {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, conversationId: id }),
      });
      if (!response.ok || !response.body) {
        const { message } = await response.json().catch(() => ({ message: null }));
        throw new Error(message ?? "The analyst isn't responding. Try again in a moment.");
      }
      let finished = false;
      for await (const event of readEvents(response.body)) {
        if (event.type === "text") update((t) => ({ ...t, answer: t.answer + event.text }));
        if (event.type === "result") update((t) => ({ ...t, results: [...t.results, event.result] }));
        if (event.type === "error") update((t) => ({ ...t, error: event.message }));
        finished ||= event.type === "done" || event.type === "error";
      }
      if (!finished) throw new Error("The connection dropped before the answer was finished. Ask again.");
    } catch (error) {
      if (!controller.signal.aborted) update((t) => ({ ...t, error: error instanceof Error ? error.message : "Something went wrong." }));
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    request.current?.abort();
    setConversationId(null);
    setTurns([]);
    setBusy(false);
  }

  return (
    <section aria-label="Analyst" className="flex max-h-[44rem] min-h-96 flex-col rounded-xl bg-surface xl:max-h-[calc(100dvh-2rem)]">
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <h2 className="heading text-lg">Ask about sales</h2>
        {turns.length > 0 && <button type="button" onClick={startOver} className="link min-h-10 text-sm text-muted">New chat</button>}
      </div>

      <div ref={log} className="min-h-0 flex-1 overflow-y-auto px-5 py-3" role="log" aria-busy={busy} tabIndex={0} aria-label="Conversation">
        {turns.length === 0 && (
          <>
            <p className="text-muted">
              {mode === "claude"
                ? "Claude answers by querying the shop's orders, and shows you each query it ran."
                : "Running without an API key, so this matches keywords instead of asking Claude. The queries and charts are real."}
            </p>
            <ul className="mt-4 grid gap-2">
              {SUGGESTIONS.map((s) => (
                <li key={s}><button type="button" onClick={() => ask(s)} className="w-full rounded-lg bg-soft px-4 py-3 text-left font-medium hover:bg-line">{s}</button></li>
              ))}
            </ul>
          </>
        )}
        {turns.map((turn, i) => (
          <article key={turn.id} className="mb-7 last:mb-2">
            <h3 className="ml-auto w-fit max-w-[88%] rounded-xl rounded-br-sm bg-soft px-4 py-2 leading-normal font-medium">{turn.question}</h3>
            {turn.results.map((result, r) => (
              <div key={r} className="mt-3 rounded-lg p-3 ring-1 ring-line">
                <p className="text-sm font-semibold">{describeSpec(result.spec)}</p>
                <p className="text-sm text-muted">{describeRange(result.spec)}</p>
                {result.spec.by !== "none" && <div className="mt-3"><MetricView result={result} height={180} /></div>}
              </div>
            ))}
            {turn.answer && <p className="mt-3 whitespace-pre-line">{turn.answer}</p>}
            {turn.error && <p role="alert" className="mt-3 font-medium">{turn.error}</p>}
            {busy && i === turns.length - 1 && !turn.answer && <p className="mt-3 text-muted">{turn.results.length ? "Reading the numbers…" : "Working out what to look up…"}</p>}
          </article>
        ))}
      </div>

      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <input aria-label="Your question" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300}
          placeholder="Revenue by region last 90 days" className="field min-w-0 flex-1" autoComplete="off" />
        <button className="btn btn-primary" disabled={busy || !draft.trim()}>Ask</button>
      </form>
    </section>
  );
}

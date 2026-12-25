import { askClaude, explainError } from "@/features/analyst/claude";
import { CANNOT_ANSWER, parseQuestion, summarise } from "@/features/analyst/keywords";
import { analystRequest, type AnalystEvent } from "@/features/analyst/protocol";
import {
  currentMode, finishTurn, loadConversation, MAX_TURNS, overLimit, startTurn, toHistory,
} from "@/features/analyst/turns";
import { runMetric } from "@/features/metrics/query";
import { toIsoDate, type MetricResult, type MetricSpec } from "@/features/metrics/spec";
import { getWorkspace } from "@/lib/workspace";

export const maxDuration = 60;

const refuse = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const parsed = analystRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse(400, "Ask a question of up to 300 characters.");
  const { question, conversationId } = parsed.data;

  const { db, workspaceId } = await getWorkspace();
  const mode = currentMode();
  const earlier = await loadConversation(db, workspaceId, conversationId);
  if (earlier.length >= MAX_TURNS) return refuse(409, "This chat is full. Start a new one to keep going.");
  if (mode === "claude") {
    const limit = await overLimit(db, workspaceId);
    if (limit) return refuse(429, limit);
  }
  const turnId = await startTurn(db, { workspaceId, conversationId, question, mode });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const now = new Date();
      const today = toIsoDate(now);
      const results: MetricResult[] = [];
      let answer = "";
      const emit = (event: AnalystEvent) => {
        if (event.type === "text") answer += event.text;
        if (event.type === "result") results.push(event.result);
        if (!request.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const runQuery = (spec: MetricSpec) => runMetric(db, workspaceId, spec, now);

      try {
        let apiMessages: unknown[] | null = null;
        if (mode === "claude") {
          apiMessages = await askClaude({
            question, today, history: toHistory(earlier), runQuery, emit, signal: request.signal,
          });
        } else {
          const previous = (earlier.at(-1)?.results as MetricResult[] | undefined)?.at(-1)?.spec;
          const spec = parseQuestion(question, today, previous);
          if (spec) {
            const result = await runQuery(spec);
            emit({ type: "result", result });
            emit({ type: "text", text: summarise(result) });
          } else {
            emit({ type: "text", text: CANNOT_ANSWER });
          }
        }
        await finishTurn(db, turnId, { answer, results, apiMessages });
        emit({ type: "done" });
      } catch (error) {
        if (!request.signal.aborted) {
          console.error("analyst:", error);
          emit({ type: "error", message: explainError(error) });
        }
      } finally {
        if (!request.signal.aborted) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

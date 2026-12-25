import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { metricSpecSchema, type MetricResult, type MetricSpec } from "@/features/metrics/spec";
import { PRODUCTS } from "@/lib/catalog";
import type { AnalystEvent } from "./protocol";

export const DEFAULT_MODEL = "claude-opus-5-6";
const MAX_STEPS = 5;

const SYSTEM = `You answer questions about sales at Updraft, a small kite shop, for the person who runs it.

Use query_sales for every figure you state. Never estimate a figure or work from memory. If a question needs several figures, ask for them in the same turn. Each query is shown to the reader as a chart next to your answer, so do not list its rows again.

Money is in US cents in query results; write it as dollars. Weeks start on Monday and all dates are UTC. When no period is given, use the last 30 days including today. Today is unfinished, so say so if it affects the answer.

Lead with the answer, then the one or two facts that explain it, in at most three short sentences of plain text without Markdown. The data shows what sold, not why; if asked for a cause, say what the data shows and that the cause is a guess. If the question is not about these sales, say what you can help with instead.

Products: ${PRODUCTS.map((p) => `${p.name} (${p.id}, ${p.kind})`).join("; ")}.`;

type Ask = {
  question: string;
  today: string;
  history: Anthropic.Beta.BetaMessageParam[];
  runQuery: (spec: MetricSpec) => Promise<MetricResult>;
  emit: (event: AnalystEvent) => void;
  signal?: AbortSignal;
  client?: Anthropic;
  model?: string;
};

// send the returned messages back as they are, the API checks they haven't changed
export async function askClaude({
  question, today, history, runQuery, emit, signal,
  client = new Anthropic(), model = process.env.ANALYST_MODEL || DEFAULT_MODEL,
}: Ask): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const querySales = betaZodTool({
    name: "query_sales",
    description: "Look up one sales measure for a date range, optionally grouped, filtered and compared with the period before.",
    inputSchema: metricSpecSchema,
    run: async (spec) => {
      const result = await runQuery(spec);
      emit({ type: "result", result });
      return JSON.stringify({
        rows: result.rows, total: result.total, previousTotal: result.previousTotal,
        ...(spec.compare && result.previousTotal === null && { note: "The records do not go back far enough to compare." }),
      });
    },
  });

  const runner = client.beta.messages.toolRunner({
    model,
    max_tokens: 8000,
    max_iterations: MAX_STEPS,
    output_config: { effort: "low" },
    // date goes in the question, not here, so caching works
    system: SYSTEM,
    cache_control: { type: "ephemeral" },
    tools: [querySales],
    messages: [...history, { role: "user", content: `Today is ${today}.\n\n${question}` }],
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thread: false,
    stream: true,
  }, { signal });

  let last: Anthropic.Beta.BetaMessage | undefined;
  for await (const stream of runner) {
    let wroteText = false;
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        wroteText = true;
        emit({ type: "text", text: event.delta.text });
      }
    }
    last = await stream.finalMessage();
    const callsTools = last.content.some((block) => block.type === "tool_use");
    // anything else could be a half-finished tool call
    if (last.stop_reason !== "tool_use") {
      if (callsTools || last.stop_reason === "refusal") throw new AnalystStopped(last.stop_reason);
      break;
    }
    if (wroteText) emit({ type: "text", text: "\n\n" });
  }
  if (!last || last.stop_reason === "tool_use") throw new AnalystStopped("max_iterations");

  return [...runner.params.messages.slice(history.length), { role: "assistant", content: last.content }];
}

export class AnalystStopped extends Error {
  constructor(readonly reason: string | null) {
    super(`The model stopped early: ${reason}`);
  }
}

export function explainError(error: unknown): string {
  if (error instanceof AnalystStopped) {
    return error.reason === "refusal"
      ? "Claude declined to answer that. Try a question about the shop's sales."
      : "That question took too many steps. Try asking for one thing at a time.";
  }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return "The API key for this site was rejected. The dashboard still works without it.";
  }
  if (error instanceof Anthropic.RateLimitError) return "Claude is busy right now. Try again in a minute.";
  return "Something went wrong while answering. Try asking again.";
}

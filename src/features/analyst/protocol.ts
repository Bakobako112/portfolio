import { z } from "zod";
import type { MetricResult } from "@/features/metrics/spec";

export type AnalystMode = "claude" | "demo";

export type AnalystEvent =
  | { type: "text"; text: string }
  | { type: "result"; result: MetricResult }
  | { type: "error"; message: string }
  | { type: "done" };

export const analystRequest = z.object({
  question: z.string().trim().min(1).max(300),
  conversationId: z.uuid(),
});

export type AnalystTurn = { id: string; question: string; answer: string; results: MetricResult[] };

export async function* readEvents(body: ReadableStream<Uint8Array<ArrayBuffer>>): AsyncGenerator<AnalystEvent> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += value ?? "";
      const lines = buffer.split("\n");
      buffer = done ? "" : lines.pop()!;
      for (const line of lines) if (line) yield JSON.parse(line) as AnalystEvent;
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

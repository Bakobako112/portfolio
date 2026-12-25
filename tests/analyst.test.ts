import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import Anthropic from "@anthropic-ai/sdk";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { analystTurns } from "@/db/schema";
import type { Db } from "@/db/types";
import { AnalystStopped, askClaude } from "@/features/analyst/claude";
import { EVAL_CASES, matches } from "@/features/analyst/evals";
import { parseQuestion, summarise } from "@/features/analyst/keywords";
import { readEvents, type AnalystEvent } from "@/features/analyst/protocol";
import { overLimit } from "@/features/analyst/turns";
import { runMetric } from "@/features/metrics/query";
import { createTestDb, createWorkspace } from "./db";

const TODAY = "2026-06-17"; // wednesday

let db: Db;
let ws: string;
beforeAll(async () => { db = await createTestDb(); ws = await createWorkspace(db); });

describe("keyword analyst", () => {
  for (const { question, expect: expected, keywords } of EVAL_CASES) {
    it(`${keywords ? "handles" : "is known to miss"}: ${question}`, () => {
      const spec = parseQuestion(question, TODAY);
      const passed = expected ? spec !== null && matches(spec, expected(TODAY)) : spec === null;
      expect(passed).toBe(keywords);
    });
  }

  it("carries the last question into a follow-up", () => {
    const first = parseQuestion("revenue by region last 90 days", TODAY)!;
    expect(parseQuestion("and for stunt kites?", TODAY, first)).toMatchObject({
      measure: "revenue", by: "region", from: first.from, filters: { kind: "stunt" },
    });
  });

  it("does not claim shares for order counts, which overlap between products", () => {
    const spec = { measure: "orders", by: "product", from: "2026-06-01", to: "2026-06-17", filters: {}, compare: false } as const;
    const rows = [{ key: "a", label: "A", value: 60 }, { key: "b", label: "B", value: 50 }];
    expect(summarise({ spec, rows, total: 80, previousTotal: null })).not.toContain("%");
  });
});

describe("event stream", () => {
  it("reassembles lines split across chunks, including multi-byte characters", async () => {
    const events: AnalystEvent[] = [{ type: "text", text: "Café → $1" }, { type: "done" }];
    const bytes = new TextEncoder().encode(events.map((e) => JSON.stringify(e)).join("\n") + "\n");
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      start(c) { for (const byte of bytes) c.enqueue(new Uint8Array([byte])); c.close(); },
    });
    const seen = [];
    for await (const event of readEvents(body)) seen.push(event);
    expect(seen).toEqual(events);
  });
});

// fake messages API
describe("Claude analyst, against a scripted API", () => {
  type Block = { type: "text"; text: string } | { type: "tool_use"; id: string; name: string; input: unknown };
  let server: Server;
  let client: Anthropic;
  let script: { blocks: Block[]; stop: string }[] = [];
  let requests: { messages: { role: string; content: unknown }[] }[] = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (d) => (body += d)).on("end", () => {
        requests.push(JSON.parse(body));
        const { blocks, stop } = script.shift()!;
        res.writeHead(200, { "content-type": "text/event-stream" });
        const send = (type: string, data: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
        send("message_start", { message: { id: "msg_1", type: "message", role: "assistant", model: "stub", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
        blocks.forEach((block, index) => {
          const isText = block.type === "text";
          send("content_block_start", { index, content_block: isText ? { type: "text", text: "" } : { ...block, input: {} } });
          send("content_block_delta", { index, delta: isText ? { type: "text_delta", text: block.text } : { type: "input_json_delta", partial_json: JSON.stringify(block.input) } });
          send("content_block_stop", { index });
        });
        send("message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 1 } });
        send("message_stop", {});
        res.end();
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    client = new Anthropic({ apiKey: "test", baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, maxRetries: 0 });
  });
  afterAll(() => { server.close(); });
  beforeEach(() => { requests = []; });

  const input = { measure: "revenue", by: "region", from: "2026-06-01", to: "2026-06-17" };
  const call = (id: string, value: unknown): Block => ({ type: "tool_use", id, name: "query_sales", input: value });
  const ask = async (history: Anthropic.Beta.BetaMessageParam[] = []) => {
    const events: AnalystEvent[] = [];
    const messages = await askClaude({
      question: "Revenue by region?", today: TODAY, history, client,
      runQuery: (spec) => runMetric(db, ws, spec), emit: (e) => events.push(e),
    });
    return { events, messages };
  };

  it("runs the query, streams the answer and returns replayable history", async () => {
    script = [
      { blocks: [call("t1", input)], stop: "tool_use" },
      { blocks: [{ type: "text", text: "West led." }], stop: "end_turn" },
    ];
    const { events, messages } = await ask();
    expect(events.map((e) => e.type)).toEqual(["result", "text"]);
    expect(messages.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant"]);
    expect(requests[1].messages.slice(0, 1)).toEqual(requests[0].messages);

    script = [{ blocks: [{ type: "text", text: "Same." }], stop: "end_turn" }];
    await ask(messages);
    expect(requests[2].messages.slice(0, 4)).toMatchObject(messages as object[]);
    expect(requests[2].messages).toHaveLength(5);
  });

  it("sends an invalid query back to the model instead of running it", async () => {
    script = [
      { blocks: [call("t1", { ...input, measure: "profit" })], stop: "tool_use" },
      { blocks: [{ type: "text", text: "There is no profit figure." }], stop: "end_turn" },
    ];
    const { events } = await ask();
    expect(events.map((e) => e.type)).toEqual(["text"]);
    expect(requests[1].messages.at(-1)).toMatchObject({ content: [{ type: "tool_result", tool_use_id: "t1", is_error: true }] });
  });

  it("does not run a call from a reply that was cut off", async () => {
    script = [{ blocks: [call("t1", input)], stop: "max_tokens" }];
    await expect(ask()).rejects.toBeInstanceOf(AnalystStopped);
    expect(requests).toHaveLength(1);
  });

  it("stops a model that keeps querying", async () => {
    script = Array.from({ length: 9 }, (_, i) => ({ blocks: [call(`t${i}`, input)], stop: "tool_use" }));
    await expect(ask()).rejects.toBeInstanceOf(AnalystStopped);
    expect(requests.length).toBeLessThanOrEqual(5);
  });
});

describe("limits", () => {
  it("stops one visitor at 20 questions a day without stopping others", async () => {
    const [heavy, light] = [await createWorkspace(db), await createWorkspace(db)];
    await db.insert(analystTurns).values(Array.from({ length: 20 }, () => ({
      workspaceId: heavy, conversationId: crypto.randomUUID(), question: "q", mode: "claude" as const,
    })));
    expect(await overLimit(db, heavy)).toContain("20 questions");
    expect(await overLimit(db, light)).toBeNull();
  });
});

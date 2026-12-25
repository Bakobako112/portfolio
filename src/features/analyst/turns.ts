import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";
import type Anthropic from "@anthropic-ai/sdk";
import { analystTurns } from "@/db/schema";
import type { Db } from "@/db/types";
import type { MetricResult } from "@/features/metrics/spec";
import type { AnalystMode, AnalystTurn } from "./protocol";

export const MAX_TURNS = 12;
const VISITOR_DAILY_LIMIT = 20;
const siteDailyLimit = () => Number(process.env.ANALYST_DAILY_LIMIT) || 200;

export const currentMode = (): AnalystMode => (process.env.ANTHROPIC_API_KEY ? "claude" : "demo");

export async function loadConversation(db: Db, workspaceId: string, conversationId: string) {
  return db.select().from(analystTurns)
    .where(and(eq(analystTurns.workspaceId, workspaceId), eq(analystTurns.conversationId, conversationId)))
    .orderBy(asc(analystTurns.id));
}

export async function loadLatestConversation(db: Db, workspaceId: string) {
  const [latest] = await db.select({ id: analystTurns.conversationId }).from(analystTurns)
    .where(eq(analystTurns.workspaceId, workspaceId)).orderBy(desc(analystTurns.id)).limit(1);
  if (!latest) return null;
  const rows = await loadConversation(db, workspaceId, latest.id);
  const turns: AnalystTurn[] = rows.filter((r) => r.answer !== "").map((r) => ({
    id: String(r.id), question: r.question, answer: r.answer, results: r.results as MetricResult[],
  }));
  return { id: latest.id, turns };
}

export function toHistory(rows: { question: string; answer: string; apiMessages: unknown[] | null }[]) {
  return rows.filter((r) => r.answer !== "").flatMap((r) => (r.apiMessages as Anthropic.Beta.BetaMessageParam[] | null) ?? [
    { role: "user" as const, content: r.question },
    { role: "assistant" as const, content: r.answer },
  ]);
}

export async function overLimit(db: Db, workspaceId: string): Promise<string | null> {
  const [row] = await db.select({
    site: count(),
    visitor: sql<number>`count(*) filter (where ${analystTurns.workspaceId} = ${workspaceId})`.mapWith(Number),
  }).from(analystTurns).where(and(
    eq(analystTurns.mode, "claude"), gte(analystTurns.createdAt, sql`now() - interval '24 hours'`),
  ));
  if (row.visitor >= VISITOR_DAILY_LIMIT) return `That's ${VISITOR_DAILY_LIMIT} questions in a day, which is the limit for this demo.`;
  if (row.site >= siteDailyLimit()) return "The demo has reached its question limit for today. The dashboard still works.";
  return null;
}

// saved before calling the model so failed ones count too
export async function startTurn(db: Db, turn: { workspaceId: string; conversationId: string; question: string; mode: AnalystMode }) {
  const [row] = await db.insert(analystTurns).values(turn).returning({ id: analystTurns.id });
  return row.id;
}

export async function finishTurn(
  db: Db, id: number, result: { answer: string; results: MetricResult[]; apiMessages: unknown[] | null },
) {
  await db.update(analystTurns).set(result).where(eq(analystTurns.id, id));
}

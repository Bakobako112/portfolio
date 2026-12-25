// hits the real API, so this costs money
import { askClaude } from "../src/features/analyst/claude";
import { EVAL_CASES, matches } from "../src/features/analyst/evals";
import { runMetric } from "../src/features/metrics/query";
import { toIsoDate, type MetricSpec } from "../src/features/metrics/spec";
import { createTestDb, createWorkspace } from "../tests/db";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("Set ANTHROPIC_API_KEY to run the evals.");
  process.exit(1);
}
const db = await createTestDb();
const workspaceId = await createWorkspace(db);
const today = toIsoDate(new Date());

const outcomes = await Promise.all(EVAL_CASES.map(async ({ question, expect }) => {
  const specs: MetricSpec[] = [];
  let answer = "";
  try {
    await askClaude({
      question, today, history: [],
      runQuery: (spec) => { specs.push(spec); return runMetric(db, workspaceId, spec); },
      emit: (event) => { if (event.type === "text") answer += event.text; },
    });
  } catch (error) {
    answer = String(error);
  }
  const passed = expect ? specs.some((spec) => matches(spec, expect(today))) : specs.length === 0;
  return { question, passed, specs, answer };
}));

for (const { question, passed, specs, answer } of outcomes) {
  console.log(`${passed ? "pass" : "FAIL"}  ${question}`);
  if (!passed) console.log(`      queries: ${JSON.stringify(specs)}\n      answer: ${answer}`);
}
const passes = outcomes.filter((o) => o.passed).length;
console.log(`\n${passes} of ${outcomes.length} passed`);
process.exit(passes === outcomes.length ? 0 : 1);

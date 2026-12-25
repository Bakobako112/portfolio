import { MetricView } from "@/components/charts/metric-view";
import { KiteArt } from "@/components/kite-art";
import { listCards } from "@/features/board/board";
import { COLUMN_IDS, COLUMN_LABEL } from "@/features/board/arrange";
import { runMetric } from "@/features/metrics/query";
import { addDays, toIsoDate } from "@/features/metrics/spec";
import type { AppId } from "@/lib/apps";
import { getProduct } from "@/lib/catalog";
import { getWorkspace } from "@/lib/workspace";

export const PREVIEWS: Record<AppId, () => React.ReactNode> = {
  updraft: StorePreview, windsock: DashboardPreview, groundcrew: BoardPreview,
};

const FLOCK = [
  { id: "sanjo", place: "left-[6%] top-[2%] w-[27%] -rotate-6" },
  { id: "heron", place: "left-[36%] -top-[4%] w-[33%] rotate-3" },
  { id: "patang", place: "left-[73%] top-[8%] w-[23%] rotate-12" },
  { id: "bellows", place: "left-[14%] top-[51%] w-[28%] rotate-6" },
  { id: "switchback", place: "left-[50%] top-[38%] w-[38%] -rotate-6" },
];

function StorePreview() {
  return (
    <div className="relative aspect-[5/3]" aria-hidden="true">
      {FLOCK.map(({ id, place }, i) => (
        <div key={id} className={`absolute ${place}`}>
          <div className="sway origin-[50%_70%]" style={{ animationDelay: `${-i * 0.9}s`, animationDuration: `${2.8 + i * 0.35}s` }}>
            <KiteArt product={getProduct(id)!} className="w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function DashboardPreview() {
  const { db, workspaceId } = await getWorkspace();
  const now = new Date();
  const today = toIsoDate(now);
  const result = await runMetric(db, workspaceId, { measure: "revenue", by: "day", from: addDays(today, -29), to: today, filters: {}, compare: true }, now);
  return (
    <div className="rounded-xl bg-surface p-4 sm:p-5">
      <p className="heading mb-3">Revenue, last 30 days</p>
      <MetricView result={result} height={230} />
    </div>
  );
}

async function BoardPreview() {
  const { db, workspaceId } = await getWorkspace();
  const cards = await listCards(db, workspaceId);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {COLUMN_IDS.slice(0, 3).map((column, i) => (
        <div key={column} className={`rounded-xl bg-soft p-3 ${i === 2 ? "max-sm:hidden" : ""}`}>
          <p className="heading mb-2">{COLUMN_LABEL[column]}</p>
          <ul className="grid gap-2">
            {cards.filter((c) => c.column === column).slice(0, 3).map((c) => (
              <li key={c.id} className="rounded-lg bg-surface p-2.5 text-sm leading-snug font-medium">{c.title}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

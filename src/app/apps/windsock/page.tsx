import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalystPanel } from "@/features/analyst/analyst-panel";
import { currentMode, loadLatestConversation } from "@/features/analyst/turns";
import { Dashboard } from "@/features/metrics/dashboard";
import { DashboardFrame } from "@/features/metrics/dashboard-frame";
import { parseView } from "@/features/metrics/view";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = {
  title: "Windsock, sales dashboard",
  description: "Sales for a small kite shop, with an analyst you can ask questions.",
};

export default function WindsockPage({ searchParams }: PageProps<"/apps/windsock">) {
  return (
    <div data-app="windsock" className="min-h-[calc(100dvh-3rem)] bg-bg text-ink">
      <main className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6">
        <h1 className="display text-3xl">Windsock</h1>
        <p className="mt-1 mb-6 text-muted">Sales at Updraft. Orders you place in the store show up here. <a href="#analyst" className="link font-medium whitespace-nowrap text-ink xl:hidden">Ask the analyst</a></p>
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
          <div className="min-w-0">
            <Suspense fallback={<Loading className="h-[60rem]">Adding up the sales…</Loading>}><Filtered searchParams={searchParams} /></Suspense>
          </div>
          <div id="analyst" className="min-w-0 scroll-mt-4 xl:sticky xl:top-4">
            <Suspense fallback={<Loading className="h-96">Opening the analyst…</Loading>}><Analyst /></Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}

const Loading = ({ className, children }: { className: string; children: string }) => (
  <div className={`rounded-xl bg-surface p-5 text-muted ${className}`}>{children}</div>
);

async function Filtered({ searchParams }: Pick<PageProps<"/apps/windsock">, "searchParams">) {
  const view = parseView(await searchParams);
  return <DashboardFrame view={view}><Dashboard view={view} /></DashboardFrame>;
}

async function Analyst() {
  const { db, workspaceId } = await getWorkspace();
  return <AnalystPanel mode={currentMode()} conversation={await loadLatestConversation(db, workspaceId)} />;
}

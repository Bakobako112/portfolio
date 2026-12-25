"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense, useTransition } from "react";
import { resetDemoAction } from "@/features/store/actions";
import { APPS } from "@/lib/apps";
import { site } from "@/site.config";
import { KiteArt } from "./kite-art";

export function AppBar() {
  const [resetting, startTransition] = useTransition();
  return (
    <header className="bg-[#17212b] text-[#e9eff4]">
      <div className="flex flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link href="/" className="flex min-h-12 items-center font-semibold hover:underline focus-visible:outline-white">
          <span aria-hidden="true" className="mr-2">←</span>{site.name}
        </Link>
        {/* needs suspense or the build fails on the order page */}
        <Suspense fallback={<Tabs current={null} />}><CurrentTabs /></Suspense>
        <button type="button" disabled={resetting} onClick={() => startTransition(resetDemoAction)}
          className="ml-auto min-h-12 text-sm text-[#b4c1cc] hover:text-white focus-visible:outline-white disabled:opacity-60">
          {resetting ? "Resetting…" : "Reset demo data"}
        </button>
      </div>
    </header>
  );
}

function CurrentTabs() {
  return <Tabs current={useSelectedLayoutSegment()} />;
}

function Tabs({ current }: { current: string | null }) {
  return (
    <nav aria-label="Demo apps" className="order-last -mx-1 flex w-full sm:order-none sm:mx-0 sm:w-auto">
      {APPS.map((app) => (
        <Link key={app.id} href={app.href} aria-current={current === app.id ? "page" : undefined}
          className="flex min-h-12 items-center gap-2 border-b-2 border-transparent px-2 text-[#b4c1cc] hover:text-white focus-visible:outline-white aria-[current=page]:border-[#ffc629] aria-[current=page]:text-white sm:px-3">
          <KiteArt product={app.mark} className="size-5" />{app.name}
        </Link>
      ))}
    </nav>
  );
}

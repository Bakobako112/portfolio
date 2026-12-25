"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useTransition } from "react";
import { CHANNEL_LABEL, CHANNELS, REGION_LABEL, REGIONS, type Channel, type Region } from "@/lib/catalog";
import { RANGE_LABEL, viewHref, type RangeId, type View } from "./view";

const NavigateContext = createContext<(href: string) => void>(() => {});

export function DashboardFrame({ view, children }: { view: View; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = (href: string) => startTransition(() => router.replace(href, { scroll: false }));
  const change = (changes: Partial<View>) => navigate(viewHref(view, { ...changes, page: 1 }));

  return (
    <NavigateContext value={navigate}>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Filters">
        <Select label="Period" value={view.range} onChange={(v) => change({ range: v as RangeId })}
          options={Object.entries(RANGE_LABEL)} />
        <Select label="Region" value={view.region ?? ""} onChange={(v) => change({ region: (v || undefined) as Region | undefined })}
          options={[["", "All regions"], ...REGIONS.map((r) => [r, REGION_LABEL[r]] as [string, string])]} />
        <Select label="Channel" value={view.channel ?? ""} onChange={(v) => change({ channel: (v || undefined) as Channel | undefined })}
          options={[["", "All channels"], ...CHANNELS.map((c) => [c, CHANNEL_LABEL[c]] as [string, string])]} />
      </div>
      <div aria-busy={pending} className={`mt-6 transition-opacity ${pending ? "opacity-55" : ""}`}>{children}</div>
    </NavigateContext>
  );
}

function Select({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (value: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field font-medium">
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

export function ViewLink({ href, ...props }: { href: string } & Omit<React.ComponentProps<"a">, "href">) {
  const navigate = use(NavigateContext);
  return (
    <a {...props} href={href} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(href);
    }} />
  );
}

import { z } from "zod";
import { CHANNELS, REGIONS } from "@/lib/catalog";
import { addDays, type Filters } from "./spec";

export const RANGES = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 } as const;
export type RangeId = keyof typeof RANGES;
export const RANGE_LABEL: Record<RangeId, string> = {
  "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days", "12m": "Last 12 months",
};
export const SORTS = ["newest", "oldest", "largest", "smallest"] as const;
export type Sort = (typeof SORTS)[number];

const viewSchema = z.object({
  range: z.enum(Object.keys(RANGES) as [RangeId, ...RangeId[]]).catch("30d"),
  region: z.enum(REGIONS).optional().catch(undefined),
  channel: z.enum(CHANNELS).optional().catch(undefined),
  sort: z.enum(SORTS).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type View = z.infer<typeof viewSchema>;
export const parseView = (params: Record<string, string | string[] | undefined>): View => viewSchema.parse(params);

export function viewHref(view: View, changes: Partial<View>) {
  const next = { ...view, ...changes };
  const query = new URLSearchParams();
  if (next.range !== "30d") query.set("range", next.range);
  if (next.region) query.set("region", next.region);
  if (next.channel) query.set("channel", next.channel);
  if (next.sort !== "newest") query.set("sort", next.sort);
  if (next.page > 1) query.set("page", String(next.page));
  const text = query.toString();
  return `/apps/windsock${text ? `?${text}` : ""}`;
}

export function viewWindow(view: View, today: string): { from: string; to: string; filters: Filters } {
  const { region, channel } = view;
  return {
    from: addDays(today, 1 - RANGES[view.range]), to: today,
    filters: { ...(region && { region }), ...(channel && { channel }) },
  };
}

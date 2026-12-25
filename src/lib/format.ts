import type { Measure } from "@/features/metrics/spec";

const money0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const money2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const moneyCompact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" });
const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const dateTime = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC",
});

export const formatPrice = (cents: number) => (cents % 100 === 0 ? money0 : money2).format(cents / 100);
export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatMonth = (iso: string) => month.format(new Date(iso));
export const formatDateTime = (date: Date) => dateTime.format(date);
export const formatCount = (n: number, one: string, many = `${one}s`) => `${integer.format(n)} ${n === 1 ? one : many}`;

export function formatMeasure(measure: Measure, value: number) {
  if (measure === "revenue") return money0.format(value / 100);
  if (measure === "average_order") return money2.format(value / 100);
  return integer.format(value);
}

export function formatAxis(measure: Measure, value: number) {
  if (measure === "revenue" || measure === "average_order") {
    return value >= 1_000_000 ? moneyCompact.format(value / 100) : money0.format(value / 100);
  }
  return integer.format(value);
}

export function change(value: number, previous: number | null | undefined): number | null {
  return previous ? (value - previous) / previous : null;
}
export const formatChange = (ratio: number) => {
  const percent = Math.round(Math.abs(ratio) * 100);
  return percent === 0 ? "No change" : `${ratio > 0 ? "Up" : "Down"} ${integer.format(percent)}%`;
};

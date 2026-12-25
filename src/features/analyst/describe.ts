import { type Dimension, type Measure, type MetricSpec } from "@/features/metrics/spec";
import { CHANNEL_LABEL, getProduct, KIND_LABEL, REGION_LABEL } from "@/lib/catalog";
import { formatDay } from "@/lib/format";

export const MEASURE_LABEL: Record<Measure, string> = {
  revenue: "Revenue", orders: "Orders", units: "Units sold", average_order: "Average order",
};
const BY_LABEL: Record<Dimension, string> = {
  none: "", day: "by day", week: "by week", month: "by month",
  product: "by product", kind: "by type", region: "by region", channel: "by channel",
};

export function describeRange(spec: Pick<MetricSpec, "from" | "to">) {
  return spec.from === spec.to ? formatDay(spec.from) : `${formatDay(spec.from)} to ${formatDay(spec.to)}`;
}

export function describeSpec(spec: MetricSpec) {
  const { product, kind, region, channel } = spec.filters;
  const filters = [
    product && getProduct(product)?.name, kind && KIND_LABEL[kind], region && REGION_LABEL[region], channel && CHANNEL_LABEL[channel],
  ].filter(Boolean);
  return [`${MEASURE_LABEL[spec.measure]} ${BY_LABEL[spec.by]}`.trim(), ...filters].join(", ");
}


import { BarList } from "@/components/charts/bar-list";
import { MetricView } from "@/components/charts/metric-view";
import { MEASURE_LABEL } from "@/features/analyst/describe";
import { CHANNEL_LABEL, REGION_LABEL } from "@/lib/catalog";
import { change, formatChange, formatDateTime, formatMeasure, formatPrice } from "@/lib/format";
import { getWorkspace } from "@/lib/workspace";
import { ViewLink } from "./dashboard-frame";
import { listOrders, PAGE_SIZE } from "./orders-list";
import { runMetric } from "./query";
import { MEASURES, toIsoDate, type Dimension, type Measure } from "./spec";
import { viewHref, viewWindow, type Sort, type View } from "./view";

export async function Dashboard({ view }: { view: View }) {
  const { db, workspaceId } = await getWorkspace();
  const now = new Date();
  const range = viewWindow(view, toIsoDate(now));
  const metric = (measure: Measure, by: Dimension) =>
    runMetric(db, workspaceId, { measure, by, ...range, compare: true }, now);

  const [totals, trend, byProduct, byRegion, byChannel, orders] = await Promise.all([
    Promise.all(MEASURES.map((m) => metric(m, "none"))),
    metric("revenue", view.range === "12m" ? "week" : "day"),
    metric("revenue", "product"),
    metric("revenue", "region"),
    metric("revenue", "channel"),
    listOrders(db, workspaceId, view, range.from, now),
  ]);

  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line lg:grid-cols-4">
        {totals.map(({ spec, total, previousTotal }) => {
          const delta = change(total, previousTotal);
          return (
            <div key={spec.measure} className="bg-surface p-4 sm:p-5">
              <dt className="text-sm text-muted">{MEASURE_LABEL[spec.measure]}</dt>
              <dd className="heading mt-1 text-2xl sm:text-3xl">{formatMeasure(spec.measure, total)}</dd>
              <dd className="mt-1 text-sm text-muted">{delta === null ? "Nothing earlier to compare" : `${formatChange(delta)} on the period before`}</dd>
            </div>
          );
        })}
      </dl>

      <Panel title={view.range === "12m" ? "Revenue by week" : "Revenue by day"}><MetricView result={trend} height={280} /></Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Revenue by product"><BarList rows={byProduct.rows} measure="revenue" /></Panel>
        <div className="grid content-start gap-4">
          <Panel title="Revenue by region"><BarList rows={byRegion.rows} measure="revenue" /></Panel>
          <Panel title="Revenue by channel"><BarList rows={byChannel.rows} measure="revenue" /></Panel>
        </div>
      </div>
      <OrdersTable view={view} {...orders} />
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="min-w-0 rounded-xl bg-surface p-4 sm:p-5"><h2 className="heading mb-4 text-lg">{title}</h2>{children}</section>;
}

function OrdersTable({ view, total, rows }: { view: View } & Awaited<ReturnType<typeof listOrders>>) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = (view.page - 1) * PAGE_SIZE + 1;
  return (
    <Panel title="Orders">
      <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <table className="w-full min-w-xl text-left">
          <thead className="text-sm text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-4 font-medium">Order</th>
              <SortHeader view={view} first="newest" second="oldest">Placed (UTC)</SortHeader>
              <th scope="col" className="py-2 pr-4 font-medium">Region</th>
              <th scope="col" className="py-2 pr-4 font-medium">Channel</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Items</th>
              <SortHeader view={view} first="largest" second="smallest" right>Total</SortHeader>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pr-4 font-medium">
                  {o.id.slice(0, 6).toUpperCase()}
                  {o.mine && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-accent-ink">Yours</span>}
                </td>
                <td className="py-2.5 pr-4">{formatDateTime(o.createdAt)}</td>
                <td className="py-2.5 pr-4">{REGION_LABEL[o.region]}</td>
                <td className="py-2.5 pr-4">{CHANNEL_LABEL[o.channel]}</td>
                <td className="py-2.5 pr-4 text-right">{o.units}</td>
                <td className="py-2.5 text-right font-medium">{formatPrice(o.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="py-6 text-muted">No orders match these filters.</p>}
      <nav aria-label="Pages of orders" className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
        <p>{rows.length > 0 && `${first.toLocaleString("en-US")} to ${(first + rows.length - 1).toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`}</p>
        <div className="flex gap-2">
          {view.page > 1 && <ViewLink className="btn btn-quiet min-h-10 text-sm" href={viewHref(view, { page: view.page - 1 })}>Previous</ViewLink>}
          {view.page < pages && <ViewLink className="btn btn-quiet min-h-10 text-sm" href={viewHref(view, { page: view.page + 1 })}>Next</ViewLink>}
        </div>
      </nav>
    </Panel>
  );
}

function SortHeader({ view, first, second, right, children }: { view: View; first: Sort; second: Sort; right?: boolean; children: string }) {
  const active = view.sort === first || view.sort === second;
  const descending = view.sort === first;
  return (
    <th scope="col" className={`font-medium ${right ? "text-right" : "pr-4"}`} aria-sort={active ? (descending ? "descending" : "ascending") : undefined}>
      <ViewLink className={`inline-flex min-h-10 items-center gap-1 hover:text-ink ${active ? "text-ink" : ""}`} href={viewHref(view, { sort: descending ? second : first, page: 1 })}>
        {children}{active && <span aria-hidden="true">{descending ? "↓" : "↑"}</span>}
      </ViewLink>
    </th>
  );
}

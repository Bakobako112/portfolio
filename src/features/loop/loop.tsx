import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { KiteArt } from "@/components/kite-art";
import { events, type EventPayload } from "@/db/schema";
import { listCards } from "@/features/board/board";
import { COLUMN_LABEL } from "@/features/board/arrange";
import { runMetric } from "@/features/metrics/query";
import { toIsoDate } from "@/features/metrics/spec";
import { getStock } from "@/features/store/cart";
import { APPS } from "@/lib/apps";
import { FEATURED_PRODUCT_ID, getProduct } from "@/lib/catalog";
import { formatCount, formatDateTime, formatMeasure, formatPrice } from "@/lib/format";
import { getWorkspace } from "@/lib/workspace";
import { LoopButtons } from "./loop-buttons";

const [store, dashboard, board] = APPS;

export async function Loop() {
  const { db, workspaceId } = await getWorkspace();
  const now = new Date();
  const today = toIsoDate(now);
  const totals = (measure: "revenue" | "orders") =>
    runMetric(db, workspaceId, { measure, by: "none", from: today, to: today, filters: {}, compare: false }, now);
  const [stock, revenue, orders, cards, log] = await Promise.all([
    getStock(db, workspaceId), totals("revenue"), totals("orders"), listCards(db, workspaceId),
    db.select().from(events).where(eq(events.workspaceId, workspaceId)).orderBy(desc(events.id)).limit(4),
  ]);

  const kite = getProduct(FEATURED_PRODUCT_ID)!;
  const onHand = stock[kite.id];
  const restock = cards.filter((c) => c.productId === kite.id).at(-1);
  const todo = cards.filter((c) => c.column === "todo");

  return (
    <div className="rounded-2xl bg-surface">
      <div className="grid divide-line max-md:divide-y md:grid-cols-3 md:divide-x">
        <Stage app={store}>
          <div className="flex items-center gap-4">
            <KiteArt product={kite} className="size-20 shrink-0" />
            <div>
              <p className="font-semibold">{kite.name}, {formatPrice(kite.priceCents)}</p>
              <Changing value={onHand}>{onHand === 0 ? "Sold out" : `${onHand} in stock`}</Changing>
            </div>
          </div>
        </Stage>
        <Stage app={dashboard}>
          <Changing value={revenue.total} className="display text-4xl">{formatMeasure("revenue", revenue.total)}</Changing>
          <p className="text-muted">Today so far, from {formatCount(orders.total, "order")}</p>
        </Stage>
        <Stage app={board}>
          {restock ? (
            <Changing value={`${restock.id}${restock.column}`} className="rounded-lg bg-soft px-3 py-2.5">
              <span className="font-semibold">{restock.title}</span>
              <span className="block text-sm text-muted">{restock.received ? "Done, stock received" : `In ${COLUMN_LABEL[restock.column]}, filed by the store`}</span>
            </Changing>
          ) : (
            <>
              <p className="rounded-lg bg-soft px-3 py-2.5"><span className="font-semibold">{todo[0]?.title ?? "Nothing to do"}</span>{todo.length > 1 && <span className="block text-sm text-muted">and {todo.length - 1} more to do</span>}</p>
              <p className="mt-2 text-sm text-muted">{onHand - kite.stock.reorderAt === 1 ? "The next order files a restock card." : "No restock needed."}</p>
            </>
          )}
        </Stage>
      </div>

      <div className="grid gap-6 border-t border-line p-5 sm:p-6 md:grid-cols-[auto_1fr] md:gap-12">
        <LoopButtons soldOut={onHand === 0} canRestock={restock !== undefined && !restock.received} kiteName={kite.name} />
        <ol className="grid content-start gap-1.5" aria-label="What just happened">
          {log.length === 0 && <li className="text-muted">Your copy of the shop is quiet. Place an order and follow it through.</li>}
          {log.map((event) => (
            <li key={event.id} className="arrive flex gap-3">
              <time className="shrink-0 text-muted tabular-nums" dateTime={event.createdAt.toISOString()}>{formatDateTime(event.createdAt).split(", ")[1]}</time>
              <span>{describeEvent(event.payload)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function describeEvent(event: EventPayload) {
  if (event.type === "order.placed") return `Order for ${formatPrice(event.totalCents)} placed in Updraft and counted in Windsock`;
  const name = getProduct(event.productId)?.name;
  if (event.type === "stock.low") return `${name} fell to ${event.onHand}, so Groundcrew got a restock card`;
  return `${event.quantity} × ${name} received, ${event.onHand} on sale again`;
}

function Stage({ app, children }: { app: (typeof APPS)[number]; children: React.ReactNode }) {
  return (
    <section className="flex flex-col p-5 sm:p-6">
      <h3 className="mb-4 flex items-baseline justify-between gap-3">
        <Link href={app.href} className="heading text-lg hover:underline">{app.name}</Link>
        <span className="text-sm text-muted">{app.kind.split(" with")[0]}</span>
      </h3>
      <div className="my-auto">{children}</div>
    </section>
  );
}

// new key restarts the animation
function Changing({ value, className = "", children }: { value: string | number; className?: string; children: React.ReactNode }) {
  return <p key={value} className={`arrive w-fit ${className}`}>{children}</p>;
}

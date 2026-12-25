import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KiteArt } from "@/components/kite-art";
import { orderItems, orders } from "@/db/schema";
import { listCards } from "@/features/board/board";
import { getProduct, REGION_LABEL, type Region } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { getWorkspace } from "@/lib/workspace";
import { isUuid } from "@/lib/workspace-cookie";

export const metadata: Metadata = { title: "Order placed" };

export default function OrderPage({ params }: PageProps<"/apps/updraft/orders/[id]">) {
  return (
    <Suspense fallback={<p className="py-16 text-muted">Loading your order…</p>}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: Pick<PageProps<"/apps/updraft/orders/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { db, workspaceId } = await getWorkspace();
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.workspaceId, workspaceId)));
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  const restocks = (await listCards(db, workspaceId))
    .filter((c) => c.productId && !c.received && items.some((i) => i.productId === c.productId));

  return (
    <div className="max-w-2xl">
      <h1 className="display mt-10 text-4xl">Order placed</h1>
      <p className="mt-3 text-lg text-muted">
        Order {id.slice(0, 6).toUpperCase()}, {formatPrice(order.totalCents)}, going to {REGION_LABEL[order.region as Region]}. It is a test order, so nothing was charged.
      </p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {items.map((item) => {
          const product = getProduct(item.productId);
          return product && (
            <li key={item.productId} className="flex items-center gap-4 py-3">
              <KiteArt product={product} className="size-14" />
              <span className="flex-1">{item.quantity} × {product.name}</span>
              <span className="tabular-nums">{formatPrice(item.quantity * item.unitCents)}</span>
            </li>
          );
        })}
      </ul>
      <h2 className="heading mt-10 text-2xl">What the order set off</h2>
      <ul className="mt-3 grid gap-2">
        <li>It is in today&rsquo;s sales. <Link className="link font-medium" href="/apps/windsock">Find it in Windsock</Link></li>
        {restocks.map((card) => (
          <li key={card.id}>Stock ran low, which filed “{card.title}”. <Link className="link font-medium" href="/apps/groundcrew">See the card in Groundcrew</Link></li>
        ))}
      </ul>
      <Link href="/apps/updraft" className="btn btn-quiet mt-8">Back to the shop</Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useOptimistic, useTransition } from "react";
import { KiteArt } from "@/components/kite-art";
import { REGION_LABEL, REGIONS } from "@/lib/catalog";
import { formatCount, formatPrice } from "@/lib/format";
import { checkoutAction, setQuantityAction } from "./actions";
import { cartTotals, MAX_PER_LINE, type CartLine } from "./cart-totals";

export function CartView({ lines, idempotencyKey }: { lines: CartLine[]; idempotencyKey: string }) {
  const [shown, setShown] = useOptimistic(lines, (current, next: { id: string; quantity: number }) =>
    current.map((l) => (l.product.id === next.id ? { ...l, quantity: next.quantity } : l)).filter((l) => l.quantity > 0));
  const [saving, startTransition] = useTransition();
  const [state, checkout, buying] = useActionState(checkoutAction, null);
  const totals = cartTotals(shown);

  const setQuantity = (id: string, quantity: number) => startTransition(async () => {
    setShown({ id, quantity });
    await setQuantityAction(id, quantity);
  });

  if (shown.length === 0) {
    return (
      <div className="py-16">
        <p className="text-lg">Your cart is empty.</p>
        <Link href="/apps/updraft" className="btn btn-primary mt-5">See what flies today</Link>
      </div>
    );
  }
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <ul className="divide-y divide-line border-y border-line">
        {shown.map(({ product, quantity, onHand }) => (
          <li key={product.id} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-4 gap-y-2 py-4">
            <KiteArt product={product} className="w-full" />
            <div>
              <Link href={`/apps/updraft/${product.id}`} className="font-semibold hover:underline">{product.name}</Link>
              <p className="text-sm text-muted">{formatPrice(product.priceCents)} each</p>
              {quantity > onHand && (
                <p className="text-sm font-medium text-accent">{onHand === 0 ? "Sold out" : `Only ${onHand} in stock`}</p>
              )}
            </div>
            <p className="text-right font-semibold tabular-nums">{formatPrice(product.priceCents * quantity)}</p>
            <div className="col-start-2 flex items-center gap-1">
              <Step label={`One fewer ${product.name}`} onClick={() => setQuantity(product.id, quantity - 1)}>−</Step>
              <span className="w-8 text-center tabular-nums" aria-label={`Quantity ${quantity}`}>{quantity}</span>
              <Step label={`One more ${product.name}`} disabled={quantity >= Math.min(onHand, MAX_PER_LINE)} onClick={() => setQuantity(product.id, quantity + 1)}>+</Step>
              <button type="button" className="link ml-3 min-h-10 text-sm text-muted" onClick={() => setQuantity(product.id, 0)}>
                Remove<span className="sr-only"> {product.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form action={checkout} className="rounded-xl bg-surface p-6">
        <h2 className="heading text-xl">Checkout</h2>
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <label className="mt-4 block text-sm font-semibold" htmlFor="region">Ship to</label>
        <select id="region" name="region" defaultValue="west" className="field mt-1 w-full">
          {REGIONS.map((r) => <option key={r} value={r}>{REGION_LABEL[r]}</option>)}
        </select>
        <dl className="mt-5 grid grid-cols-2 gap-y-1">
          <dt className="text-muted">{formatCount(totals.units, "item")}</dt><dd className="text-right tabular-nums">{formatPrice(totals.totalCents)}</dd>
          <dt className="text-muted">Shipping</dt><dd className="text-right">Free</dd>
          <dt className="heading mt-2 text-lg">Total</dt><dd className="heading mt-2 text-right text-lg">{formatPrice(totals.totalCents)}</dd>
        </dl>
        <button className="btn btn-primary mt-5 w-full" disabled={buying || saving}>{buying ? "Placing order…" : "Place test order"}</button>
        <p role="alert" className="mt-3 font-medium text-accent empty:hidden">{state?.error}</p>
        <p className="mt-3 text-sm text-muted">This is a demo. Nothing is charged or shipped, and no personal details are asked for.</p>
      </form>
    </div>
  );
}

function Step({ label, children, ...props }: { label: string } & React.ComponentProps<"button">) {
  return <button type="button" aria-label={label} className="btn btn-quiet min-h-10 w-10 px-0 text-lg" {...props}>{children}</button>;
}

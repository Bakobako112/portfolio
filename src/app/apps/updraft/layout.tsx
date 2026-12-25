import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCart } from "@/features/store/cart";
import { cartTotals } from "@/features/store/cart-totals";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: { default: "Updraft, a kite shop", template: "%s, Updraft" } };

export default function StoreLayout({ children }: LayoutProps<"/apps/updraft">) {
  return (
    <div data-app="updraft" className="min-h-[calc(100dvh-3rem)] bg-bg text-ink">
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="flex items-center justify-between pt-5">
          <Link href="/apps/updraft" className="display text-2xl">Updraft</Link>
          <Link href="/apps/updraft/cart" className="btn btn-quiet">
            Cart<Suspense fallback={null}><CartCount /></Suspense>
          </Link>
        </div>
        <main>{children}</main>
      </div>
    </div>
  );
}

async function CartCount() {
  const { db, workspaceId } = await getWorkspace();
  const { units } = cartTotals(await getCart(db, workspaceId));
  return units > 0 ? <span className="rounded-full bg-accent px-2 text-sm text-accent-ink tabular-nums" aria-label={`${units} items`}>{units}</span> : null;
}

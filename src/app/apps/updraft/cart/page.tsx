import type { Metadata } from "next";
import { Suspense } from "react";
import { getCart } from "@/features/store/cart";
import { CartView } from "@/features/store/cart-view";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <>
      <h1 className="display mt-10 mb-6 text-4xl">Cart</h1>
      <Suspense fallback={<p className="py-16 text-muted">Loading your cart…</p>}><Cart /></Suspense>
    </>
  );
}

async function Cart() {
  const { db, workspaceId } = await getWorkspace();
  const lines = await getCart(db, workspaceId);
  return <CartView lines={lines} idempotencyKey={crypto.randomUUID()} />;
}

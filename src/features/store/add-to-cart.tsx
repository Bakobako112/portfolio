"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCartAction } from "./actions";

export function AddToCart({ productId, soldOut }: { productId: string; soldOut: boolean }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "added" | "failed">("idle");
  const add = () => startTransition(async () => {
    try {
      await addToCartAction(productId);
      setStatus("added");
    } catch {
      setStatus("failed");
    }
  });
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" onClick={add} disabled={pending || soldOut} className="btn btn-primary min-w-36">
        {soldOut ? "Sold out" : pending ? "Adding…" : "Add to cart"}
      </button>
      <p role="status">
        {status === "added" && <>Added. <Link href="/apps/updraft/cart" className="link font-medium">Go to the cart</Link></>}
        {status === "failed" && "That didn't go through. Try again."}
      </p>
    </div>
  );
}

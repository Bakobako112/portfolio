import type { Product } from "@/lib/catalog";

export const MAX_PER_LINE = 20;

export type CartLine = { product: Product; quantity: number; onHand: number };

export function cartTotals(lines: Pick<CartLine, "product" | "quantity">[]) {
  return {
    units: lines.reduce((sum, l) => sum + l.quantity, 0),
    totalCents: lines.reduce((sum, l) => sum + l.quantity * l.product.priceCents, 0),
  };
}

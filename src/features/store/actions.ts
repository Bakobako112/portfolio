"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { listCards, moveCard } from "@/features/board/board";
import { FEATURED_PRODUCT_ID, getProduct, PRODUCT_IDS, REGIONS } from "@/lib/catalog";
import { resetWorkspace } from "@/lib/provision";
import { getWorkspace } from "@/lib/workspace";
import { addToCart, setQuantity } from "./cart";
import { MAX_PER_LINE } from "./cart-totals";
import { checkoutCart, OutOfStockError, placeOrder } from "./orders";

const productId = z.enum(PRODUCT_IDS);
export type FormState = { error: string } | null;

export async function addToCartAction(id: string) {
  const { db, workspaceId } = await getWorkspace();
  await addToCart(db, workspaceId, productId.parse(id));
  refresh();
}

export async function setQuantityAction(id: string, quantity: number) {
  const { db, workspaceId } = await getWorkspace();
  await setQuantity(db, workspaceId, productId.parse(id), z.int().min(0).max(MAX_PER_LINE).parse(quantity));
  refresh();
}

export async function checkoutAction(_state: FormState, form: FormData): Promise<FormState> {
  const input = z.object({ region: z.enum(REGIONS), idempotencyKey: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose where the order should go." };

  const { db, workspaceId } = await getWorkspace();
  let order;
  try {
    order = await checkoutCart(db, { workspaceId, ...input.data });
  } catch (error) {
    if (!(error instanceof OutOfStockError)) throw error;
    const name = getProduct(error.productId)?.name ?? "that item";
    return {
      error: error.onHand === 0
        ? `${name} has sold out. Remove it from the cart to continue.`
        : `There are only ${error.onHand} of ${name} left. Lower the quantity to continue.`,
    };
  }
  if (!order) return { error: "The cart is empty." };
  refresh();
  redirect(`/apps/updraft/orders/${order.orderId}`);
}

export async function placeTestOrderAction(): Promise<FormState> {
  const { db, workspaceId } = await getWorkspace();
  try {
    await placeOrder(db, {
      workspaceId, region: "west", idempotencyKey: crypto.randomUUID(),
      lines: [{ productId: FEATURED_PRODUCT_ID, quantity: 1 }],
    });
  } catch (error) {
    if (!(error instanceof OutOfStockError)) throw error;
    return { error: "Sold out. Finish the restock card to put more on sale." };
  }
  refresh();
  return null;
}

export async function finishRestockAction(): Promise<FormState> {
  const { db, workspaceId } = await getWorkspace();
  const card = (await listCards(db, workspaceId)).find((c) => c.productId === FEATURED_PRODUCT_ID && !c.received);
  if (card) await moveCard(db, workspaceId, { cardId: card.id, column: "done", beforeId: null });
  refresh();
  return null;
}

export async function resetDemoAction() {
  const { db, workspaceId } = await getWorkspace();
  await resetWorkspace(db, workspaceId);
  refresh();
}

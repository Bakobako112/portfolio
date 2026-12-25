"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { COLUMNS } from "@/db/schema";
import { getProduct } from "@/lib/catalog";
import { getWorkspace } from "@/lib/workspace";
import { cardInput, createCard, deleteCard, moveCard, moveInput, updateCard, type MoveInput } from "./board";

type Result = { ok: true; message?: string } | { ok: false; message: string };
const invalid = (error: z.ZodError): Result => ({ ok: false, message: error.issues[0].message });

export async function moveCardAction(input: MoveInput): Promise<Result> {
  const { db, workspaceId } = await getWorkspace();
  const result = await moveCard(db, workspaceId, moveInput.parse(input));
  refresh();
  if (!result.ok) return { ok: false, message: "That card no longer exists." };
  if (!result.received) return { ok: true };
  const { productId, quantity } = result.received;
  return { ok: true, message: `${quantity} × ${getProduct(productId)?.name} are back on sale in Updraft.` };
}

export async function createCardAction(column: string, title: string): Promise<Result> {
  const input = cardInput.safeParse({ title, label: "shop" });
  if (!input.success) return invalid(input.error);
  const { db, workspaceId } = await getWorkspace();
  await createCard(db, workspaceId, z.enum(COLUMNS).parse(column), input.data);
  refresh();
  return { ok: true };
}

export async function updateCardAction(id: string, form: { title: string; notes: string; label: string }): Promise<Result> {
  const input = cardInput.safeParse(form);
  if (!input.success) return invalid(input.error);
  const { db, workspaceId } = await getWorkspace();
  await updateCard(db, workspaceId, z.uuid().parse(id), input.data);
  refresh();
  return { ok: true };
}

export async function deleteCardAction(id: string): Promise<Result> {
  const { db, workspaceId } = await getWorkspace();
  await deleteCard(db, workspaceId, z.uuid().parse(id));
  refresh();
  return { ok: true };
}

import { sql } from "drizzle-orm";
import {
  bigserial, check, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  priceCents: integer("price_cents").notNull(),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey(),
  createdAt: at("created_at").notNull().defaultNow(),
  lastSeenAt: at("last_seen_at").notNull().defaultNow(),
}, (t) => [index("workspaces_last_seen_idx").on(t.lastSeenAt)]);

const workspaceRef = () => uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" });

export const inventory = pgTable("inventory", {
  workspaceId: workspaceRef().notNull(),
  productId: text("product_id").notNull().references(() => products.id),
  onHand: integer("on_hand").notNull(),
}, (t) => [
  primaryKey({ columns: [t.workspaceId, t.productId] }),
  check("inventory_not_negative", sql`${t.onHand} >= 0`),
]);

export const cartItems = pgTable("cart_items", {
  workspaceId: workspaceRef().notNull(),
  productId: text("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull(),
}, (t) => [
  primaryKey({ columns: [t.workspaceId, t.productId] }),
  check("cart_quantity_range", sql`${t.quantity} between 1 and 20`),
]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  // null = shared sales history
  workspaceId: workspaceRef(),
  region: text("region").notNull(),
  channel: text("channel").notNull(),
  totalCents: integer("total_cents").notNull(),
  idempotencyKey: uuid("idempotency_key"),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  index("orders_workspace_created_idx").on(t.workspaceId, t.createdAt),
  uniqueIndex("orders_idempotency_idx").on(t.workspaceId, t.idempotencyKey),
]);

export const orderItems = pgTable("order_items", {
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull(),
  unitCents: integer("unit_cents").notNull(),
}, (t) => [primaryKey({ columns: [t.orderId, t.productId] })]);

export const COLUMNS = ["todo", "doing", "waiting", "done"] as const;
export type ColumnId = (typeof COLUMNS)[number];

export const cards = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: workspaceRef().notNull(),
  column: text("board_column").$type<ColumnId>().notNull(),
  position: doublePrecision("position").notNull(),
  title: text("title").notNull(),
  notes: text("notes").notNull().default(""),
  label: text("label").notNull(),
  // only set on restock cards
  productId: text("product_id").references(() => products.id),
  receivedAt: at("received_at"),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  index("cards_board_idx").on(t.workspaceId, t.column, t.position),
  uniqueIndex("cards_one_open_restock_idx")
    .on(t.workspaceId, t.productId)
    .where(sql`${t.productId} is not null and ${t.receivedAt} is null`),
]);

export type EventPayload =
  | { type: "order.placed"; orderId: string; totalCents: number; units: number }
  | { type: "stock.low"; productId: string; onHand: number }
  | { type: "stock.received"; productId: string; quantity: number; onHand: number };

export const events = pgTable("events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  workspaceId: workspaceRef().notNull(),
  payload: jsonb("payload").$type<EventPayload>().notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [index("events_workspace_idx").on(t.workspaceId, t.id)]);

export const analystTurns = pgTable("analyst_turns", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  workspaceId: workspaceRef().notNull(),
  conversationId: uuid("conversation_id").notNull(),
  mode: text("mode").$type<"claude" | "demo">().notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull().default(""),
  results: jsonb("results").$type<unknown[]>().notNull().default([]),
  apiMessages: jsonb("api_messages").$type<unknown[]>(),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  index("analyst_turns_conversation_idx").on(t.workspaceId, t.conversationId, t.id),
  index("analyst_turns_created_idx").on(t.createdAt),
]);

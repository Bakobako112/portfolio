import type { Product } from "./catalog";

export type AppId = "updraft" | "windsock" | "groundcrew";
export type AppInfo = {
  id: AppId; name: string; kind: string; href: string; summary: string;
  source: string; stack: string[]; mark: Pick<Product, "shape" | "colours">;
};

export const APPS: AppInfo[] = [
  {
    id: "updraft", name: "Updraft", kind: "Online store", href: "/apps/updraft",
    summary: "A kite shop you browse by wind speed, with a cart, live stock and a checkout that cannot oversell.",
    source: "src/features/store", stack: ["Server Actions", "Postgres transactions", "Optimistic UI"],
    mark: { shape: "delta", colours: ["red", "yellow", "navy"] },
  },
  {
    id: "windsock", name: "Windsock", kind: "Analytics with an AI analyst", href: "/apps/windsock",
    summary: "A sales dashboard with an analyst that answers questions by running typed queries, and shows you each one.",
    source: "src/features/metrics", stack: ["Claude tool use", "Streaming", "SQL", "SVG charts"],
    mark: { shape: "rokkaku", colours: ["blue", "yellow", "navy"] },
  },
  {
    id: "groundcrew", name: "Groundcrew", kind: "Kanban board", href: "/apps/groundcrew",
    summary: "The shop's task board. Low stock files its own card, and finishing that card puts the stock back on sale.",
    source: "src/features/board", stack: ["Drag and drop", "Keyboard support", "Optimistic UI"],
    mark: { shape: "diamond", colours: ["teal", "yellow", "white"] },
  },
];

export const getApp = (id: string) => APPS.find((a) => a.id === id);

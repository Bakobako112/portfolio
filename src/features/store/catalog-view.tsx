"use client";

import Link from "next/link";
import { useState } from "react";
import { KiteArt } from "@/components/kite-art";
import { KIND_LABEL, PRODUCTS, type Kind, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { describeWind, flyability, WIND_MAX, WIND_MIN } from "./wind";

const KIND_FILTERS: (Kind | "all")[] = ["all", "single_line", "stunt", "accessory"];

export function CatalogView() {
  const [wind, setWind] = useState(11);
  const [kind, setKind] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const found = (PRODUCTS as readonly Product[]).filter((p) =>
    (kind === "all" || p.kind === kind) && `${p.name} ${p.summary} ${p.skill ?? ""} ${p.shape}`.toLowerCase().includes(query));
  const flying = found.filter((p) => p.wind && flyability(p.wind, wind) === "flies");
  const grounded = found.filter((p) => p.wind && flyability(p.wind, wind) !== "flies");
  const accessories = found.filter((p) => !p.wind);

  return (
    <div style={{ "--gust": wind / 5, "--period": `${(5.2 - wind / 8).toFixed(2)}s` } as React.CSSProperties}>
      <section className="grid items-end gap-x-12 gap-y-6 pt-10 pb-8 lg:grid-cols-[1fr_minmax(0,26rem)]">
        <div>
          <h1 className="display text-4xl sm:text-5xl">What will fly today?</h1>
          <p className="mt-3 max-w-prose text-lg text-muted">Every kite has a range of wind it likes. Set yours and see what goes up.</p>
        </div>
        <div className="rounded-xl bg-surface p-5">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="wind" className="font-semibold">Wind speed</label>
            <output htmlFor="wind" className="heading text-3xl">{wind} mph</output>
          </div>
          <input
            id="wind" type="range" min={WIND_MIN} max={WIND_MAX} value={wind} onChange={(e) => setWind(Number(e.target.value))}
            aria-valuetext={`${wind} miles per hour. ${describeWind(wind)}.`} className="mt-3 h-6 w-full accent-accent"
          />
          <p className="mt-1 text-sm text-muted">{describeWind(wind)}</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-y border-line py-3">
        <div role="group" aria-label="Type" className="flex flex-wrap gap-1">
          {KIND_FILTERS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
              className="min-h-10 rounded-lg px-3 font-medium hover:bg-soft aria-pressed:bg-ink aria-pressed:text-bg">
              {k === "all" ? "Everything" : KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Search the shop" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="field w-full sm:ml-auto sm:w-56" />
      </div>
      <p className="sr-only" role="status">{flying.length} kites fly at {wind} mph</p>

      {found.length === 0 && (
        <p className="py-16 text-center text-muted">Nothing matches “{search}”. Try a shorter word, or a shape like “delta”.</p>
      )}
      {flying.length > 0 && <Shelf title={`Good in ${wind} mph`} products={flying} flying />}
      {flying.length === 0 && grounded.length > 0 && (
        <p className="py-10 text-lg">Nothing here flies in {wind} mph. Try {wind < 10 ? "a little more" : "a little less"} wind.</p>
      )}
      {grounded.length > 0 && <Shelf title="Not today" products={grounded} wind={wind} />}
      {accessories.length > 0 && <Shelf title="Line, winders and repairs" products={accessories} />}
    </div>
  );
}

function Shelf({ title, products, flying = false, wind }: { title: string; products: Product[]; flying?: boolean; wind?: number }) {
  return (
    <section className="py-10">
      <h2 className="heading text-2xl">{title}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((p, i) => (
          <li key={p.id}>
            <Link href={`/apps/updraft/${p.id}`} className="group block rounded-lg">
              <div className={`mx-auto aspect-square max-w-56 p-2 transition-opacity ${wind ? "opacity-45 saturate-50" : ""}`} style={{ rotate: flying ? `${[-7, 5, -3, 8][i % 4]}deg` : undefined }}>
                <div className={flying ? "sway h-full origin-[50%_70%]" : "h-full"} style={{ animationDelay: `${-i * 0.7}s` }}>
                  <KiteArt product={p} className="h-full w-full transition-transform group-hover:scale-105" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className="font-semibold group-hover:underline">{p.name}</h3>
                <span className="tabular-nums">{formatPrice(p.priceCents)}</span>
              </div>
              <p className="text-sm text-muted">
                {p.wind ? `${p.wind[0]} to ${p.wind[1]} mph${wind ? `, ${flyability(p.wind, wind)}` : ""}` : p.summary}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

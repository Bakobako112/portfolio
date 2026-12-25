import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KiteArt } from "@/components/kite-art";
import { AddToCart } from "@/features/store/add-to-cart";
import { getStock } from "@/features/store/cart";
import { WIND_MAX, WIND_MIN } from "@/features/store/wind";
import { getProduct, PRODUCTS, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { getWorkspace } from "@/lib/workspace";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/apps/updraft/[slug]">): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return { title: product?.name, description: product?.summary };
}

export default async function ProductPage({ params }: PageProps<"/apps/updraft/[slug]">) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return (
    <>
      <Link href="/apps/updraft" className="link mt-8 inline-block text-muted">All kites</Link>
      <div className="mt-4 grid items-start gap-10 md:grid-cols-2 lg:gap-16">
        <div className="mx-auto w-full max-w-md p-6">
          <div className={product.wind ? "sway origin-[50%_70%]" : ""}><KiteArt product={product} className="w-full" /></div>
        </div>
        <div className="max-w-prose">
          <h1 className="display text-4xl sm:text-5xl">{product.name}</h1>
          <p className="mt-3 text-lg">{product.summary}</p>
          <p className="heading mt-5 text-2xl">{formatPrice(product.priceCents)}</p>
          <div className="mt-5 min-h-24">
            <Suspense fallback={<p className="text-muted">Checking stock…</p>}><Buy product={product} /></Suspense>
          </div>
          {product.wind && <WindRange range={product.wind} skill={product.skill} />}
          <p className="mt-6 leading-relaxed">{product.description}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {product.specs.map(([name, value]) => (
              <div key={name} className="flex justify-between gap-6 py-2"><dt className="text-muted">{name}</dt><dd className="text-right">{value}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}

async function Buy({ product }: { product: Product }) {
  const { db, workspaceId } = await getWorkspace();
  const onHand = (await getStock(db, workspaceId))[product.id] ?? 0;
  const low = onHand > 0 && onHand <= product.stock.reorderAt;
  return (
    <>
      <p className={low || onHand === 0 ? "font-medium text-accent" : "text-muted"}>
        {onHand === 0 ? "Sold out until the next delivery" : low ? `Only ${onHand} left` : `${onHand} in stock`}
      </p>
      <div className="mt-3"><AddToCart productId={product.id} soldOut={onHand === 0} /></div>
    </>
  );
}

function WindRange({ range: [low, high], skill }: { range: [number, number]; skill: string | null }) {
  const at = (mph: number) => ((mph - WIND_MIN) / (WIND_MAX - WIND_MIN)) * 100;
  return (
    <div className="mt-6">
      <div className="flex justify-between gap-4 font-semibold"><span>Flies in {low} to {high} mph</span><span>{skill}</span></div>
      <div className="relative mt-2 h-2.5 rounded-full bg-soft">
        <div className="absolute inset-y-0 rounded-full bg-accent" style={{ left: `${at(low)}%`, right: `${100 - at(high)}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-sm text-muted"><span>Barely a breeze</span><span>Strong wind</span></div>
    </div>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { KiteArt } from "@/components/kite-art";
import { Loop } from "@/features/loop/loop";
import { PREVIEWS } from "@/features/loop/previews";
import { APPS } from "@/lib/apps";
import { FEATURED_PRODUCT_ID, getProduct } from "@/lib/catalog";
import { site } from "@/site.config";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 sm:px-8">
      <section className="relative grid items-center gap-8 pt-12 pb-10 md:grid-cols-[1.35fr_1fr] md:pt-16 md:pb-20">
        <div>
          <h1 className="display text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.04]">{site.headline}</h1>
          <p className="mt-6 max-w-[54ch] text-lg text-muted">
            The three apps below run one small, made-up kite shop. They share a database, so what you do in one shows up in the others.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#work" className="btn btn-primary">See the work</a>
            <a href="#contact" className="btn btn-quiet">Get in touch</a>
          </div>
        </div>
        <FlyingKite />
      </section>

      <section aria-labelledby="loop-heading" className="relative">
        <h2 id="loop-heading" className="display text-3xl sm:text-4xl">Follow one order</h2>
        <p className="mt-3 mb-7 max-w-[60ch] text-lg text-muted">Buy a kite here and watch it leave the shelf, land in the sales figures and put a job on the board.</p>
        <Suspense fallback={<div className="h-96 rounded-2xl bg-surface p-6 text-muted">Opening your copy of the shop…</div>}><Loop /></Suspense>
      </section>

      <section id="work" aria-labelledby="work-heading" className="scroll-mt-6 pt-24">
        <h2 id="work-heading" className="display text-3xl sm:text-4xl">Work</h2>
        <div className="mt-8 grid gap-6">
          {APPS.map((app) => {
            const Preview = PREVIEWS[app.id];
            return (
              <article key={app.id} data-app={app.id} className="grid gap-8 rounded-2xl bg-bg p-6 text-ink sm:p-8 md:grid-cols-[1fr_1.45fr] md:items-center md:gap-12">
                <div>
                  <h3 className="display text-3xl">{app.name}</h3>
                  <p className="mt-1 font-medium">{app.kind}</p>
                  <p className="mt-4 text-muted">{app.summary}</p>
                  <p className="mt-4 text-sm text-muted">{app.stack.join(", ")}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link href={app.href} className="btn btn-primary">Open {app.name}</Link>
                    <Link href={`/work/${app.id}`} className="btn btn-quiet">How it works</Link>
                  </div>
                </div>
                <div className="min-w-0"><Suspense fallback={<div className="h-72 rounded-xl bg-soft" />}><Preview /></Suspense></div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="about" aria-labelledby="about-heading" className="scroll-mt-6 pt-24">
        <h2 id="about-heading" className="display text-3xl sm:text-4xl">About</h2>
        <div className="mt-5 grid max-w-[62ch] gap-4 text-lg">
          {site.about.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {site.location && <p className="text-muted">Based in {site.location}.</p>}
        </div>
      </section>
    </main>
  );
}

function FlyingKite() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-72 md:max-w-none" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible max-lg:hidden">
        <path d="M56 62C54 96 26 104 10 158" fill="none" stroke="var(--muted)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-[4%] rotate-12">
        <div className="sway h-full origin-[50%_66%]"><KiteArt product={getProduct(FEATURED_PRODUCT_ID)!} className="h-full w-full" /></div>
      </div>
    </div>
  );
}

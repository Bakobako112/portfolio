import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KiteArt } from "@/components/kite-art";
import { APPS, getApp } from "@/lib/apps";
import { CASE_STUDIES } from "@/lib/case-studies";
import { site } from "@/site.config";

export function generateStaticParams() {
  return APPS.map((app) => ({ slug: app.id }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const app = getApp((await params).slug);
  return { title: app && `How ${app.name} works`, description: app?.summary };
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const app = getApp((await params).slug);
  if (!app) notFound();
  const study = CASE_STUDIES[app.id];
  const next = APPS[(APPS.indexOf(app) + 1) % APPS.length];

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 md:pt-14">
      <header data-app={app.id} className="grid items-center gap-8 rounded-2xl bg-bg p-6 text-ink sm:p-10 md:grid-cols-[1fr_15rem]">
        <div>
          <p className="font-medium">{app.kind}</p>
          <h1 className="display mt-1 text-5xl sm:text-6xl">{app.name}</h1>
          <p className="mt-5 max-w-[60ch] text-lg">{study.intro}</p>
          <Link href={app.href} className="btn btn-primary mt-7">Open {app.name}</Link>
        </div>
        <KiteArt product={app.mark} className="mx-auto w-44 rotate-6 md:w-full" />
      </header>

      <div className="mx-auto max-w-3xl">
        <h2 className="display mt-16 text-3xl">{study.stepsHeading}</h2>
        <ol className="mt-6 ml-4 border-l-2 border-line">
          {study.steps.map((step, i) => (
            <li key={step.title} className="relative pb-7 pl-9 last:pb-0">
              <span aria-hidden="true" className="absolute top-0 -left-[1.0625rem] grid size-8 place-items-center rounded-full bg-ink text-sm font-semibold text-bg">{i + 1}</span>
              <h3 className="heading pt-1 text-lg">{step.title}</h3>
              <p className="mt-1 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        <h2 className="display mt-16 text-3xl">Decisions</h2>
        <div className="mt-6 grid gap-7">
          {study.decisions.map((d) => (
            <div key={d.title}><h3 className="heading text-lg">{d.title}</h3><p className="mt-1">{d.body}</p></div>
          ))}
        </div>

        <h2 className="display mt-16 text-3xl">Limits</h2>
        <ul className="mt-5 grid list-disc gap-3 pl-5">{study.limits.map((limit) => <li key={limit}>{limit}</li>)}</ul>

        <h2 className="display mt-16 text-3xl">Where to look in the code</h2>
        <dl className="mt-5 divide-y divide-line border-y border-line">
          {study.files.map((file) => (
            <div key={file.path} className="flex flex-wrap justify-between gap-x-6 py-3">
              <dt className="font-medium">{file.what}</dt>
              <dd className="font-mono text-sm wrap-anywhere text-muted">
                {site.repo ? <a className="link" href={`${site.repo}/blob/main/${file.path}`}>{file.path}</a> : file.path}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 text-lg">Next: <Link href={`/work/${next.id}`} className="link font-semibold">how {next.name} works</Link></p>
      </div>
    </main>
  );
}

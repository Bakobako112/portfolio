"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-xl content-center justify-items-start px-5">
      <h1 className="display text-4xl">Something broke on our side</h1>
      <p className="mt-3 text-lg text-muted">Your demo data is safe. Trying again usually works.</p>
      <button type="button" onClick={retry} className="btn btn-primary mt-6">Try again</button>
    </main>
  );
}

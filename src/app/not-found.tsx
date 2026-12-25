import type { Metadata } from "next";
import Link from "next/link";
import { KiteArt } from "@/components/kite-art";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[80dvh] max-w-xl content-center justify-items-start px-5">
      <KiteArt product={{ shape: "delta", colours: ["red", "yellow", "navy"] }} className="w-40 rotate-[150deg]" />
      <h1 className="display mt-6 text-4xl">This page came down</h1>
      <p className="mt-3 text-lg text-muted">The address may be wrong, or the page may have moved.</p>
      <Link href="/" className="btn btn-primary mt-6">Go to the home page</Link>
    </main>
  );
}

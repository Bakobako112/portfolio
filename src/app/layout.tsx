import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { site } from "@/site.config";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000")),
  title: { default: `${site.name}, ${site.role.toLowerCase()}`, template: `%s, ${site.name}` },
  description: site.headline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

import Link from "next/link";
import { site } from "@/site.config";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 pt-5 sm:px-8">
        <Link href="/" className="heading flex min-h-11 items-center text-lg">{site.name}</Link>
        <nav aria-label="Main" className="-mx-3 flex">
          {[["/#work", "Work"], ["/#about", "About"], ["/#contact", "Contact"]].map(([href, label]) => (
            <Link key={href} href={href} className="flex min-h-11 items-center px-3 font-medium hover:underline">{label}</Link>
          ))}
        </nav>
      </header>
      {children}
      <Contact />
    </>
  );
}

function Contact() {
  const links = [["GitHub", site.links.github], ["LinkedIn", site.links.linkedin], ["Résumé", site.links.resume]].filter(([, href]) => href);
  return (
    <footer id="contact" className="mt-24 scroll-mt-6 bg-[#17212b] text-[#e9eff4]">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="display text-3xl sm:text-4xl">Get in touch</h2>
        <p className="mt-4 text-xl"><a className="link wrap-anywhere focus-visible:outline-white" href={`mailto:${site.email}`}>{site.email}</a></p>
        {links.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-x-6">
            {links.map(([label, href]) => <li key={label}><a className="link inline-flex min-h-11 items-center focus-visible:outline-white" href={href}>{label}</a></li>)}
          </ul>
        )}
      </div>
    </footer>
  );
}

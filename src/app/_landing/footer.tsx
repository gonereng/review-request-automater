import Link from "next/link";
import { COMPETITORS } from "@/lib/marketing/competitors";
import { INDUSTRIES } from "@/lib/marketing/industries";
import { Logo } from "./logo";

type FooterLink = { href: string; label: string };

function Column({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <h2 className="text-xs font-medium tracking-wider text-neutral-300 uppercase">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm text-neutral-400">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Shared footer for the landing page and the public marketing pages. */
export function LandingFooter({ signedIn = false }: { signedIn?: boolean }) {
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: "Product",
      links: [
        { href: "/#features", label: "Features" },
        { href: "/#how-it-works", label: "How it works" },
        { href: "/#pricing", label: "Pricing" },
        { href: "/#faq", label: "FAQ" },
        { href: "/docs", label: "Docs" },
      ],
    },
    {
      title: "Free resources",
      links: [
        { href: "/tools/google-review-link", label: "Review link generator" },
        { href: "/templates/review-request", label: "Review request templates" },
        { href: "/guides/get-more-google-reviews", label: "How to get more reviews" },
      ],
    },
    {
      title: "Industries",
      links: INDUSTRIES.map((i) => ({ href: `/for/${i.slug}`, label: i.label })),
    },
    {
      title: "Compare",
      links: [
        ...COMPETITORS.map((c) => ({ href: `/alternatives/${c.slug}`, label: `${c.name} alternative` })),
        { href: "/alternatives", label: "All comparisons" },
      ],
    },
    {
      title: "Account",
      links: signedIn
        ? [{ href: "/dashboard", label: "Dashboard" }]
        : [
            { href: "/signup", label: "Start free trial" },
            { href: "/login", label: "Log in" },
          ],
    },
  ];

  return (
    <footer className="relative border-t border-white/10 bg-[#0a0908]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 xl:grid-cols-[1.2fr_4fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm text-neutral-500">Automatic Google review requests by text and email, sent after every job.</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5" aria-label="Footer">
          {columns.map((c) => (
            <Column key={c.title} {...c} />
          ))}
        </nav>
      </div>
      <div className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-6 text-xs text-neutral-500 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} Review Request Automator</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms of Use</Link>
            <Link href="/imprint" className="hover:text-white">Imprint</Link>
          </span>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-primary/10 to-transparent" aria-hidden />
    </footer>
  );
}

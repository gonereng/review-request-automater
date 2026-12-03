import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/app/dashboard/_components/icon";

/** Building blocks for long-form marketing pages (guides, templates), styled for the dark landing look. */

export function ArticleHeader({ crumb, eyebrow, title, lead, updated }: { crumb: string; eyebrow: string; title: string; lead: ReactNode; updated?: string }) {
  return (
    <header className="relative pt-32 pb-12 sm:pt-40">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute top-0 left-1/2 h-72 w-[80%] -translate-x-1/2 rounded-full bg-primary/15 blur-[110px]" />
      </div>
      <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="lp-rise mb-6 text-sm text-neutral-500">
          <Link href="/" className="hover:text-white">
            Home
          </Link>{" "}
          / <span className="text-neutral-300">{crumb}</span>
        </nav>
        <p className="lp-rise text-sm font-medium tracking-wider text-primary uppercase">{eyebrow}</p>
        <h1 className="lp-rise mt-3 text-[34px] leading-[1.1] font-semibold tracking-tight text-white sm:text-5xl">{title}</h1>
        <div className="lp-rise mt-5 text-base leading-relaxed text-neutral-400 sm:text-lg">{lead}</div>
        {updated && <p className="lp-rise mt-5 text-xs text-neutral-500">Updated {updated}</p>}
      </div>
    </header>
  );
}

export function Toc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-3 text-xs font-medium tracking-wider text-neutral-500 uppercase">On this page</div>
      <ol className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {items.map((it) => (
          <li key={it.id}>
            <a href={`#${it.id}`} className="text-neutral-300 hover:text-primary">
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ArticleSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-neutral-400 [&_b]:font-medium [&_b]:text-neutral-200 [&_li]:pl-1">{children}</div>
    </section>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 text-lg font-semibold text-white">{children}</h3>;
}

export function Bullets({ children, ordered = false }: { children: ReactNode; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return <Tag className={`space-y-2 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>{children}</Tag>;
}

export function Callout({ title, children, tone = "tip" }: { title: string; children: ReactNode; tone?: "tip" | "warning" }) {
  return (
    <div className={`rounded-xl border p-4 text-sm ${tone === "tip" ? "border-primary/30 bg-primary/[0.07]" : "border-amber-400/30 bg-amber-400/[0.06]"}`}>
      <div className={`mb-1 font-medium ${tone === "tip" ? "text-primary" : "text-amber-300"}`}>{title}</div>
      <div className="text-neutral-300">{children}</div>
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-primary underline underline-offset-2 hover:text-primary-hover">
      {children}
    </Link>
  );
}

export function CtaBox({ signedIn, title, text, trialDays }: { signedIn: boolean; title: string; text: string; trialDays: number }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-white/[0.03] to-transparent p-8 text-center sm:p-10">
      <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-neutral-400">{text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href={signedIn ? "/dashboard" : "/signup"}
          className="lp-glow inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-hover"
        >
          {signedIn ? "Go to dashboard" : `Start your ${trialDays}-day free trial`} <Icon name="arrowRight" />
        </Link>
        <Link
          href="/#how-it-works"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white transition hover:border-white/30"
        >
          See how it works
        </Link>
      </div>
    </div>
  );
}

/** Cards linking to the other resources, for internal linking at the end of each page. */
export function RelatedResources({ exclude }: { exclude: string }) {
  const all = [
    { href: "/guides/get-more-google-reviews", title: "How to get more Google reviews", text: "A step-by-step guide for local businesses." },
    { href: "/templates/review-request", title: "Review request templates", text: "Copy-ready SMS and email templates." },
    { href: "/tools/google-review-link", title: "Google review link generator", text: "Your review link and QR code, free." },
  ].filter((r) => r.href !== exclude);
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-white">More free resources</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {all.map((r) => (
          <Link key={r.href} href={r.href} className="group rounded-xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-primary/40">
            <div className="flex items-center justify-between font-medium text-white">
              {r.title} <Icon name="arrowRight" className="size-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-primary" />
            </div>
            <p className="mt-1 text-sm text-neutral-400">{r.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

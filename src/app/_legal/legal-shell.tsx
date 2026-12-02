import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { isPlaceholder, LEGAL_LAST_UPDATED } from "@/lib/legal/operator";

const pages = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
  { href: "/imprint", label: "Imprint" },
];

/** Shared frame for the legal pages; follows the app's light/dark theme. */
export function LegalShell({ title, current, children, showUpdated = true }: { title: string; current: string; children: ReactNode; showUpdated?: boolean }) {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
              <Icon name="star" className="size-[18px]" />
            </span>
            <span className="text-base font-semibold text-primary">Review Requests</span>
          </Link>
          <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Legal">
            {pages.map((p) => (
              <Link key={p.href} href={p.href} aria-current={p.href === current ? "page" : undefined} className={p.href === current ? "font-medium text-primary" : "text-neutral-600 hover:text-neutral-900"}>
                {p.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {showUpdated && <p className="mt-2 text-sm text-neutral-500">Last updated: {LEGAL_LAST_UPDATED}</p>}
        <div className="legal mt-8 space-y-4 leading-relaxed text-neutral-700">{children}</div>
      </main>
      <footer className="border-t border-line px-4 py-6 text-center text-xs text-neutral-500">© {new Date().getFullYear()} Review Request Automator</footer>
    </div>
  );
}

export function H2({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-6 pt-6 text-xl font-semibold text-neutral-900">
      {children}
    </h2>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 font-semibold text-neutral-900">{children}</h3>;
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-neutral-400">{children}</ul>;
}

/** An operator detail; still-unfilled [PLACEHOLDERS] are highlighted so they're noticed before launch. */
export function V({ v }: { v: string }) {
  if (!isPlaceholder(v)) return <>{v}</>;
  return <mark className="rounded bg-warning-subtle px-1 text-amber-900">{v}</mark>;
}

export function Mail({ v }: { v: string }) {
  if (isPlaceholder(v)) return <V v={v} />;
  return (
    <a href={`mailto:${v}`} className="text-primary underline underline-offset-2">
      {v}
    </a>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { Logo } from "./logo";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/tools/google-review-link", label: "Free review link tool" },
  { href: "/#faq", label: "FAQ" },
  { href: "/docs", label: "Docs" },
];

/** Sticky header: transparent over the hero, frosted once you scroll. Signed-in visitors get a dashboard link instead of log in / sign up. */
export function Nav({ signedIn = false }: { signedIn?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open ? "border-b border-white/10 bg-[#0a0908]/70 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm text-neutral-300 md:flex" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {signedIn ? (
            <Link href="/dashboard" className="lp-glow inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover">
              Go to dashboard <Icon name="arrowRight" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-sm text-neutral-300 transition-colors hover:text-white">
                Log in
              </Link>
              <Link href="/signup" className="lp-glow rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover">
                Start free trial
              </Link>
            </>
          )}
        </div>
        <button
          className="grid size-10 place-items-center rounded-lg text-neutral-200 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          <Icon name={open ? "close" : "menu"} className="size-5" />
        </button>
      </div>
      {open && (
        <nav className="border-t border-white/10 px-4 pb-5 pt-2 md:hidden" aria-label="Mobile">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-neutral-200">
              {l.label}
            </a>
          ))}
          {signedIn ? (
            <Link href="/dashboard" className="mt-3 block rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-medium text-white">
              Go to dashboard
            </Link>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href="/login" className="rounded-lg border border-white/15 px-4 py-2.5 text-center text-sm text-white">
                Log in
              </Link>
              <Link href="/signup" className="rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-medium text-white">
                Start free trial
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

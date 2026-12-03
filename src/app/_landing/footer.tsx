import Link from "next/link";
import { Logo } from "./logo";

/** Shared footer for the landing page and the public marketing pages (free tools). */
export function LandingFooter({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <footer className="relative border-t border-white/10 bg-[#0a0908]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-neutral-400" aria-label="Footer">
          <Link href="/#features" className="hover:text-white">Features</Link>
          <Link href="/#pricing" className="hover:text-white">Pricing</Link>
          <Link href="/tools/google-review-link" className="hover:text-white">Review link generator</Link>
          <Link href="/guides/get-more-google-reviews" className="hover:text-white">How to get more reviews</Link>
          <Link href="/templates/review-request" className="hover:text-white">Templates</Link>
          <Link href="/for" className="hover:text-white">Industries</Link>
          <Link href="/alternatives" className="hover:text-white">Compare</Link>
          <Link href="/docs" className="hover:text-white">Docs</Link>
          {signedIn ? (
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="hover:text-white">Log in</Link>
              <Link href="/signup" className="hover:text-white">Sign up</Link>
            </>
          )}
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

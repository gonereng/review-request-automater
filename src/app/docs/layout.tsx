import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { DocsSidebar } from "./_components/docs-sidebar";

export const metadata: Metadata = { title: { default: "Docs · Review Requests", template: "%s · Review Requests Docs" } };

/** Public docs; follows the app's light/dark theme. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface text-neutral-900">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
                <Icon name="star" className="size-[18px]" />
              </span>
              <span className="hidden text-base font-semibold text-primary sm:inline">Review Requests</span>
            </Link>
            <span className="text-neutral-300">/</span>
            <Link href="/docs" className="font-medium text-neutral-800">
              Docs
            </Link>
          </div>
          <Link href="/dashboard" className="rounded-md bg-primary px-3.5 py-1.5 text-sm font-medium text-white hover:bg-primary-hover">
            Open app
          </Link>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl gap-10 px-4 sm:px-6">
        <DocsSidebar />
        <main className="min-w-0 flex-1 py-10">{children}</main>
      </div>
      <footer className="border-t border-line px-4 py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Review Request Automator ·{" "}
        <Link href="/privacy" className="hover:text-neutral-800">Privacy</Link> ·{" "}
        <Link href="/terms" className="hover:text-neutral-800">Terms</Link> ·{" "}
        <Link href="/imprint" className="hover:text-neutral-800">Imprint</Link>
      </footer>
    </div>
  );
}

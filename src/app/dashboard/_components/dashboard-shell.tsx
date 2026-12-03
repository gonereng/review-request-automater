"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import { ThemeToggleButton } from "@/app/_theme/theme-controls";
import { Icon, type IconName } from "./icon";

/** `also`: other pages that belong to this menu entry, so it stays highlighted there. */
const sections: { title: string; items: { href: string; label: string; icon: IconName; also?: string[] }[] }[] = [
  {
    title: "Main",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
      // Add customer and Import CSV are buttons on the Requests page.
      { href: "/dashboard/requests", label: "Requests", icon: "list", also: ["/dashboard/new", "/dashboard/import"] },
      { href: "/dashboard/widget", label: "Review widget", icon: "star" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/dashboard/api", label: "Webhook API", icon: "code" },
      { href: "/dashboard/settings", label: "Settings", icon: "sliders" },
      { href: "/dashboard/billing", label: "Billing", icon: "card" },
    ],
  },
];

const navItem = "mx-3 my-px flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors";

function isActive(pathname: string, href: string, also: string[] = []) {
  if (href === "/dashboard") return pathname === href;
  return [href, ...also].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

export function DashboardShell({
  email,
  banner,
  children,
}: {
  email: string;
  banner: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Below lg the sidebar is a drawer (closed by default); from lg up it is docked and can be collapsed.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => setDrawerOpen(false), [pathname]);

  function toggle() {
    if (window.matchMedia("(min-width: 1024px)").matches) setCollapsed((c) => !c);
    else setDrawerOpen((o) => !o);
  }

  const docked = collapsed ? "lg:-translate-x-full" : "lg:translate-x-0";

  return (
    <div className="min-h-screen bg-surface text-neutral-900">
      {drawerOpen && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setDrawerOpen(false)} aria-hidden />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-200 ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        } ${docked}`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-line px-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-primary text-white">
              <Icon name="star" className="size-[18px]" />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-semibold text-primary">Review Requests</span>
              <span className="block text-[10px] text-neutral-400">Automator</span>
            </span>
          </Link>
          <button onClick={() => setDrawerOpen(false)} className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 lg:hidden" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-2" aria-label="Dashboard">
          {sections.map((s) => (
            <div key={s.title} className="mb-4">
              <div className="px-6 pt-2 pb-2 text-xs text-neutral-900">{s.title}</div>
              {s.items.map((item) => {
                const active = isActive(pathname, item.href, item.also);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`${navItem} ${active ? "bg-primary/10 text-primary" : "text-neutral-800 hover:text-primary"}`}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
          <form action={signOut}>
            <button className={`${navItem} w-[calc(100%-1.5rem)] text-left text-neutral-800 hover:text-primary`}>
              <Icon name="logout" />
              Sign out
            </button>
          </form>
        </nav>
      </aside>

      <div className={`transition-[margin] duration-200 ${collapsed ? "lg:ml-0" : "lg:ml-60"}`}>
        <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-line bg-surface px-4">
          <button onClick={toggle} className="grid size-9 place-items-center rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200" aria-label="Toggle sidebar">
            <Icon name="sidebar" />
          </button>
          <div className="flex items-center gap-3">
            <ThemeToggleButton />
            <span className="hidden max-w-56 truncate text-neutral-500 sm:inline">{email}</span>
            <span className="grid size-9 place-items-center rounded-full bg-primary-subtle font-medium text-primary uppercase" title={email} aria-hidden>
              {email.slice(0, 1)}
            </span>
          </div>
        </header>

        {banner}

        <main className="px-4 py-9 sm:px-5">{children}</main>

        <footer className="flex flex-wrap justify-center gap-x-5 gap-y-1 px-5 pb-8 text-neutral-500">
          <span>© {new Date().getFullYear()} Review Request Automator</span>
          <Link href="/privacy" className="hover:text-neutral-800">Privacy</Link>
          <Link href="/terms" className="hover:text-neutral-800">Terms</Link>
          <Link href="/imprint" className="hover:text-neutral-800">Imprint</Link>
        </footer>
      </div>
    </div>
  );
}

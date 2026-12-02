"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { docsNav } from "./nav";

export function DocsSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav aria-label="Docs" className="space-y-6 text-sm">
      {docsNav.map((section) => (
        <div key={section.title}>
          <div className="mb-2 text-xs font-semibold tracking-wide text-neutral-500 uppercase">{section.title}</div>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = item.href === pathname;
              return (
                <li key={item.label}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-md px-2.5 py-1.5 ${active ? "bg-primary/10 font-medium text-primary" : "text-neutral-700 hover:text-neutral-900"}`}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-neutral-400">
                      {item.label}
                      <span className="text-[11px]">{item.note}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto py-10 lg:block">{nav}</aside>
      <div className="fixed right-4 bottom-4 z-30 lg:hidden">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-lg"
          aria-expanded={open}
        >
          <Icon name={open ? "close" : "menu"} className="size-4" />
          Contents
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-4 bottom-20 z-30 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl lg:hidden">
          {nav}
        </div>
      )}
    </>
  );
}

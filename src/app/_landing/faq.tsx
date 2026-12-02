"use client";

import { useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";

/** Accordion; one answer open at a time, height animated with a grid-rows transition. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className={`rounded-xl border transition-colors ${isOpen ? "border-primary/40 bg-white/[0.05]" : "border-white/10 bg-white/[0.02]"}`}>
            <h3>
              <button
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] text-white"
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {item.q}
                <Icon name="chevronDown" className={`size-5 shrink-0 text-neutral-400 transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : ""}`} />
              </button>
            </h3>
            <div id={`faq-${i}`} className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-neutral-400">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

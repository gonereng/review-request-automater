"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fades, un-blurs and slides its content up when it scrolls into view (once). `delay` staggers siblings. */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduceMotion() || !("IntersectionObserver" in window)) {
      el.setAttribute("data-shown", "");
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.setAttribute("data-shown", "");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`lp-reveal ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/**
 * Words go from faint and blurred to sharp as the block scrolls through the viewport.
 * Words inside `highlight` are drawn in the accent color.
 */
export function WordReveal({ text, highlight = "", className = "" }: { text: string; highlight?: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(0);
  const words = text.split(" ");
  const hlStart = highlight ? text.indexOf(highlight) : -1;
  const hlWordStart = hlStart >= 0 ? text.slice(0, hlStart).split(" ").filter(Boolean).length : Infinity;

  useEffect(() => {
    if (reduceMotion()) {
      setProgress(1);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the block's top reaches 85% of the viewport, 1 when it reaches 35%
      setProgress(Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => {
        const local = Math.min(1, Math.max(0, progress * words.length * 1.15 - i));
        return (
          <span
            key={i}
            aria-hidden
            className={i >= hlWordStart ? "text-primary" : ""}
            style={{ opacity: 0.15 + 0.85 * local, filter: `blur(${(1 - local) * 6}px)`, transition: "opacity .25s, filter .25s" }}
          >
            {w}{" "}
          </span>
        );
      })}
    </p>
  );
}

/** Card with a soft glow that follows the pointer. */
export function SpotlightCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`lp-spotlight ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

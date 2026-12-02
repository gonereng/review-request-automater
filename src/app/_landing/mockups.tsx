import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/app/dashboard/_components/icon";

/* Product mockups drawn in HTML/SVG. Animations (lp-draw, lp-grow) start when a parent Reveal is shown. */

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const ds = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;
const panel = "rounded-xl border border-white/10 bg-[#141110]/90 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur";

/** Job done → wait 24h → held for the sending window → sent. */
export function TimelineMock() {
  const steps: { icon: IconName; title: string; detail: string; tone: string }[] = [
    { icon: "check", title: "Job done", detail: "Tue 18:40 · Water heater", tone: "bg-white/10 text-neutral-200" },
    { icon: "clock", title: "Waits 24 hours", detail: "Wed 18:40 · then holds for quiet hours", tone: "bg-white/10 text-neutral-200" },
    { icon: "send", title: "Sent by SMS", detail: "Thu 09:00 · inside your sending window", tone: "bg-primary text-white" },
  ];
  return (
    <div className={`${panel} p-4`}>
      <ol className="relative space-y-4">
        <span className="absolute top-4 bottom-4 left-[15px] w-px bg-gradient-to-b from-white/20 via-primary/60 to-primary" aria-hidden />
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex items-center gap-3">
            <span className={`relative grid size-8 shrink-0 place-items-center rounded-full ${s.tone}`}>
              <Icon name={s.icon} className="size-4" />
              {i === 2 && <span className="lp-ping absolute inset-0 rounded-full bg-primary/40" aria-hidden />}
            </span>
            <div className="min-w-0">
              <div className="text-sm text-white">{s.title}</div>
              <div className="truncate text-xs text-neutral-400">{s.detail}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The SMS (and an email underneath) a customer receives. */
export function MessagesMock() {
  return (
    <div className="relative grid gap-4 sm:grid-cols-[1fr_0.9fr]">
      <div className={`${panel} p-4`}>
        <div className="mb-3 flex items-center gap-2 text-xs text-neutral-400">
          <span className="grid size-6 place-items-center rounded-full bg-primary/20 text-primary">
            <Icon name="message" className="size-3.5" />
          </span>
          Joe&apos;s Plumbing · now
        </div>
        <p className="rounded-2xl rounded-bl-sm bg-white/[0.08] px-3.5 py-2.5 text-[13px] leading-relaxed text-neutral-100">
          Hi Ann, thanks for choosing Joe&apos;s Plumbing! Would you leave us a Google review?{" "}
          <span className="text-primary underline decoration-primary/50">rvw.link/r/Xb3k</span> Reply STOP to opt out.
        </p>
        <div className="mt-3 flex items-center gap-1.5 pl-1" aria-hidden>
          {[0, 160, 320].map((ms) => (
            <span key={ms} className="lp-dot size-1.5 rounded-full bg-neutral-400" style={d(ms)} />
          ))}
        </div>
      </div>
      <div className={`${panel} lp-float p-4`} style={ds(1)}>
        <div className="mb-2 flex items-center gap-2 text-xs text-neutral-400">
          <Icon name="mail" className="size-3.5" />
          How did we do, Ann?
        </div>
        <div className="space-y-1.5" aria-hidden>
          <div className="h-2 w-4/5 rounded bg-white/10" />
          <div className="h-2 w-full rounded bg-white/10" />
          <div className="h-2 w-3/5 rounded bg-white/10" />
        </div>
        <div className="mt-4 rounded-md bg-primary px-3 py-2 text-center text-xs font-medium text-white">Leave a review</div>
        <div className="mt-3 flex justify-center gap-1 text-warning" aria-label="Five stars">
          {[0, 1, 2, 3, 4].map((i) => (
            <Icon key={i} name="star" className="size-3.5 fill-current" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Sent vs clicked bars plus a click-rate line. */
export function ChartMock() {
  const bars = [
    [46, 18],
    [62, 24],
    [54, 22],
    [78, 33],
    [70, 30],
    [88, 39],
    [96, 44],
  ];
  return (
    <div className={`${panel} p-4`}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-neutral-400">Click-through to Google</div>
          <div className="text-2xl font-semibold text-white">
            41% <span className="align-middle text-xs font-normal text-success">+6 pts</span>
          </div>
        </div>
        <div className="flex gap-3 text-[11px] text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-primary" />
            Sent
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-[#f5a68c]" />
            Clicked
          </span>
        </div>
      </div>
      <div className="relative flex h-32 items-end justify-between gap-2 border-b border-white/10">
        {bars.map(([sent, clicked], i) => (
          <div key={i} className="flex h-full flex-1 items-end justify-center gap-[3px]">
            <span className="lp-grow w-full max-w-3 rounded-t bg-primary" style={{ height: `${sent}%`, ...d(i * 70) }} />
            <span className="lp-grow w-full max-w-3 rounded-t bg-[#f5a68c]" style={{ height: `${clicked}%`, ...d(i * 70 + 120) }} />
          </div>
        ))}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 300 128" preserveAspectRatio="none" aria-hidden>
          <path className="lp-draw" d="M10 92 C 50 80, 70 86, 100 70 S 160 64, 190 46 S 250 34, 290 20" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-neutral-500">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
    </div>
  );
}

/** What gets skipped and why. */
export function ChipsMock() {
  const chips: { icon: IconName; text: string; note: string; delay: number }[] = [
    { icon: "clock", text: "Asked 12 days ago", note: "Skipped", delay: 0 },
    { icon: "ban", text: "Replied STOP", note: "Opted out", delay: 1.2 },
    { icon: "list", text: "Same invoice twice", note: "Ignored", delay: 2.4 },
  ];
  return (
    <div className="space-y-2.5">
      {chips.map((c, i) => (
        <div key={c.text} className={`${panel} lp-float flex items-center gap-3 px-3.5 py-2.5 ${i === 1 ? "ml-6" : ""}`} style={ds(c.delay)}>
          <span className="grid size-7 place-items-center rounded-md bg-white/[0.08] text-neutral-300">
            <Icon name={c.icon} className="size-3.5" />
          </span>
          <span className="flex-1 text-[13px] text-neutral-200">{c.text}</span>
          <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] text-primary">{c.note}</span>
        </div>
      ))}
    </div>
  );
}

/** Center logo with four inputs connected by flowing lines. */
export function HubDiagram({ nodes }: { nodes: { icon: IconName; title: string; text: string }[] }) {
  const corners = ["top-0 left-0", "top-0 right-0", "bottom-0 left-0", "bottom-0 right-0"];
  return (
    <div className="relative mx-auto max-w-4xl">
      {/* Desktop: diagram */}
      <div className="relative hidden h-[420px] md:block">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden>
          {[
            "M180 70 C 300 70, 330 210, 400 210",
            "M620 70 C 500 70, 470 210, 400 210",
            "M180 350 C 300 350, 330 210, 400 210",
            "M620 350 C 500 350, 470 210, 400 210",
          ].map((path) => (
            <g key={path}>
              <path d={path} fill="none" stroke="white" strokeOpacity="0.08" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path d={path} className="lp-flow" fill="none" stroke="#e66239" strokeOpacity="0.8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="lp-ping absolute inset-0 rounded-2xl bg-primary/40" aria-hidden />
          <span className="lp-ping absolute inset-0 rounded-2xl bg-primary/30" style={ds(1.3)} aria-hidden />
          <span className="relative grid size-16 place-items-center rounded-2xl bg-primary text-white shadow-[0_0_60px_-6px_rgb(230_98_57/0.9)]">
            <Icon name="star" className="size-8" />
          </span>
        </div>
        {nodes.map((n, i) => (
          <div key={n.title} className={`absolute ${corners[i]} w-[260px] text-center`}>
            <HubNode {...n} />
          </div>
        ))}
      </div>
      {/* Mobile: simple list */}
      <div className="grid gap-4 sm:grid-cols-2 md:hidden">
        {nodes.map((n) => (
          <HubNode key={n.title} {...n} />
        ))}
      </div>
    </div>
  );
}

function HubNode({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <span className="grid size-12 place-items-center rounded-xl border border-white/15 bg-white/[0.04] text-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
        <Icon name={icon} className="size-5" />
      </span>
      <div className="font-medium text-white">{title}</div>
      <p className="max-w-[240px] text-sm text-neutral-400">{text}</p>
    </div>
  );
}

/** Tilted product screenshot, drawn in the dashboard's orange style. */
export function DashboardMock() {
  const tiles = [
    { label: "Requests sent", value: "1,284", tone: "bg-primary/15 border-primary/30", dot: "bg-primary" },
    { label: "Review page visits", value: "527", tone: "bg-success/10 border-success/25", dot: "bg-success" },
    { label: "Click-through", value: "41%", tone: "bg-info/10 border-info/25", dot: "bg-info" },
  ];
  return (
    <div className="[perspective:1400px]">
      <div className="mx-auto max-w-5xl origin-top [transform:rotateX(38deg)_rotateZ(-9deg)] rounded-2xl border border-white/15 bg-[#121010] p-3 shadow-[0_60px_120px_-30px_rgb(230_98_57/0.45)]">
        <div className="flex gap-3">
          <aside className="hidden w-44 shrink-0 space-y-1 rounded-xl bg-white/[0.03] p-3 sm:block">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-md bg-primary text-white">
                <Icon name="star" className="size-3.5" />
              </span>
              <span className="text-xs font-semibold text-primary">Review Requests</span>
            </div>
            {(["Dashboard", "Requests", "Webhook API", "Settings", "Billing"] as const).map((item, i) => (
              <div key={item} className={`rounded-md px-2 py-1.5 text-[11px] ${i === 0 ? "bg-primary/15 text-primary" : "text-neutral-400"}`}>
                {item}
              </div>
            ))}
          </aside>
          <div className="min-w-0 flex-1 space-y-3 p-1">
            <div className="text-sm text-white">Good morning, Joe</div>
            <div className="grid grid-cols-3 gap-3">
              {tiles.map((t) => (
                <div key={t.label} className={`rounded-lg border p-3 ${t.tone}`}>
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] text-neutral-300">
                    <span className={`size-1.5 rounded-full ${t.dot}`} />
                    {t.label}
                  </div>
                  <div className="text-lg font-semibold text-white">{t.value}</div>
                </div>
              ))}
            </div>
            <div className="flex h-32 items-end gap-2 rounded-lg border border-white/10 bg-white/[0.02] p-3">
              {[40, 55, 48, 70, 62, 82, 90, 76, 95, 88, 99, 92].map((h, i) => (
                <span key={i} className="flex-1 rounded-t bg-gradient-to-t from-primary/50 to-primary" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

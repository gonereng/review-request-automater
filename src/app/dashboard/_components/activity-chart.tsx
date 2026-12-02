"use client";

import { useEffect, useRef, useState } from "react";
import type { SeriesPoint } from "@/lib/stats/compute";
import { viz } from "./chart-tokens";

const HEIGHT = 300;
const M = { top: 12, right: 8, bottom: 28, left: 52 };
const GAP = 2; // surface gap between the two touching columns

function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  // Counts are integers, so a fractional step would round into duplicate ticks (0, 0.5, 1 → 0, 1, 1).
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag);
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step));
}

/** Column with a 2px rounded data-end and a square baseline. */
function columnPath(x: number, y: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(2, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function labelFor(date: string, bucket: "day" | "week", long = false) {
  const d = new Date(`${date}T12:00:00Z`);
  const s = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(long ? { weekday: "short" } : {}) });
  return bucket === "week" ? (long ? `Week of ${s}` : s) : s;
}

export function ActivityChart({ series, bucket }: { series: SeriesPoint[]; bucket: "day" | "week" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const innerW = width - M.left - M.right;
  const innerH = HEIGHT - M.top - M.bottom;
  const ticks = niceTicks(Math.max(0, ...series.map((p) => p.sent)));
  const yMax = ticks[ticks.length - 1];
  const y = (v: number) => M.top + innerH - (v / yMax) * innerH;
  const band = innerW / Math.max(1, series.length);
  const barW = Math.max(2, Math.min(24, (band * 0.7 - GAP) / 2));
  const labelEvery = Math.max(1, Math.ceil(series.length / Math.max(1, Math.floor(innerW / 64))));
  const p = active != null ? series[active] : null;

  return (
    <div className="space-y-3">
      <div ref={ref} className="relative" onPointerLeave={() => setActive(null)}>
        <svg width={width} height={HEIGHT} role="img" aria-label="Review requests sent and clicked over time" className="block">
          <text
            transform={`translate(12 ${M.top + innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill={viz.inkSecondary}
          >
            Requests
          </text>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? viz.baseline : viz.grid} strokeWidth={1} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={viz.inkSecondary} style={{ fontVariantNumeric: "tabular-nums" }}>
                {t.toLocaleString("en-US")}
              </text>
            </g>
          ))}

          {series.map((pt, i) => {
            const cx = M.left + band * i + band / 2;
            const x0 = cx - barW - GAP / 2;
            return (
              <g key={pt.date}>
                {active === i && <rect x={M.left + band * i} y={M.top} width={band} height={innerH} fill={viz.hoverWash} />}
                <path d={columnPath(x0, y(pt.sent), barW, y(0) - y(pt.sent))} fill={viz.sent} />
                <path d={columnPath(cx + GAP / 2, y(pt.clicked), barW, y(0) - y(pt.clicked))} fill={viz.clicked} />
                {i % labelEvery === 0 && (
                  <text x={cx} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill={viz.inkSecondary}>
                    {labelFor(pt.date, bucket)}
                  </text>
                )}
                {/* Hit target = the whole band, not just the painted columns. */}
                <rect
                  x={M.left + band * i}
                  y={M.top}
                  width={band}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${labelFor(pt.date, bucket, true)}: ${pt.sent} sent, ${pt.clicked} clicked`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="outline-none"
                />
              </g>
            );
          })}
          <line x1={M.left} x2={width - M.right} y1={y(0)} y2={y(0)} stroke={viz.baseline} strokeWidth={1} />
        </svg>

        {p && active != null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-md border border-black/10 bg-surface px-3 py-2 text-sm shadow-sm"
            style={{
              left: Math.min(Math.max(0, M.left + band * active + band / 2 - 72), width - 150),
              color: viz.ink,
            }}
          >
            <div className="mb-1 text-xs" style={{ color: viz.inkSecondary }}>
              {labelFor(p.date, bucket, true)}
            </div>
            {(
              [
                ["Sent", p.sent, viz.sent],
                ["Clicked", p.clicked, viz.clicked],
              ] as const
            ).map(([label, value, color]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="inline-block h-0.5 w-3 rounded" style={{ background: color }} />
                <span className="font-semibold tabular-nums">{value}</span>
                <span style={{ color: viz.inkSecondary }}>{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ul className="flex justify-center gap-3 text-xs" style={{ color: viz.ink }} aria-hidden>
        {(
          [
            ["Sent", viz.sent],
            ["Clicked", viz.clicked],
          ] as const
        ).map(([label, color]) => (
          <li key={label} className="flex items-center gap-1">
            <span className="inline-block size-2.5" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>

      <details className="text-sm">
        <summary className="cursor-pointer" style={{ color: viz.inkSecondary }}>
          Show data table
        </summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-xs uppercase" style={{ color: viz.inkSecondary }}>
              <tr>
                <th className="py-1 pr-4 font-medium">{bucket === "week" ? "Week of" : "Day"}</th>
                <th className="py-1 pr-4 text-right font-medium">Sent</th>
                <th className="py-1 pr-4 text-right font-medium">Clicked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {series.map((pt) => (
                <tr key={pt.date}>
                  <td className="py-1 pr-4">{labelFor(pt.date, bucket)}</td>
                  <td className="py-1 pr-4 text-right">{pt.sent}</td>
                  <td className="py-1 pr-4 text-right">{pt.clicked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

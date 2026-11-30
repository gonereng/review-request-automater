import type { BreakdownRow } from "@/lib/stats/compute";
import { compact, pct, viz } from "./chart-tokens";

/** Signed change vs the previous period. Rates compare in percentage points. */
export function Delta({ now, prev, kind, period }: { now: number | null; prev: number | null; kind: "count" | "rate"; period: string }) {
  if (now == null || prev == null) return <span style={{ color: viz.inkSecondary }}>No data for previous {period}</span>;
  let diff: number;
  let text: string;
  if (kind === "rate") {
    diff = Math.round((now - prev) * 100);
    text = `${Math.abs(diff)} pts`;
  } else {
    if (prev === 0) return <span style={{ color: viz.inkSecondary }}>None in previous {period}</span>;
    diff = Math.round(((now - prev) / prev) * 100);
    text = `${Math.abs(diff)}%`;
  }
  const color = diff > 0 ? viz.deltaUp : diff < 0 ? viz.deltaDown : viz.inkSecondary;
  const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "";
  return (
    <span>
      <span style={{ color }} className="font-medium">
        {arrow && <span aria-hidden>{arrow} </span>}
        {diff > 0 ? "up " : diff < 0 ? "down " : "no change"}
        {diff !== 0 && text}
      </span>{" "}
      <span style={{ color: viz.inkSecondary }}>vs previous {period}</span>
    </span>
  );
}

export function StatTile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="text-sm" style={{ color: viz.inkSecondary }}>
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold" style={{ color: viz.ink }}>
        {value}
      </div>
      {children && <div className="mt-1 text-xs">{children}</div>}
    </div>
  );
}

export function BreakdownTable({ title, rows, empty }: { title: string; rows: BreakdownRow[]; empty: string }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4">
      <h3 className="mb-3 font-medium" style={{ color: viz.ink }}>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm" style={{ color: viz.inkSecondary }}>
          {empty}
        </p>
      ) : (
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs uppercase" style={{ color: viz.inkSecondary }}>
            <tr>
              <th className="pb-1 font-medium" />
              <th className="pb-1 text-right font-medium">Sent</th>
              <th className="pb-1 text-right font-medium">Clicked</th>
              <th className="pb-1 pl-3 font-medium">Click rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="max-w-[10rem] truncate py-1.5 pr-2" title={r.key}>
                  {r.key}
                </td>
                <td className="py-1.5 text-right">{compact(r.sent)}</td>
                <td className="py-1.5 text-right">{compact(r.clicked)}</td>
                <td className="py-1.5 pl-3">
                  <div className="flex items-center gap-2">
                    <span className="w-9 text-right">{pct(r.clickRate)}</span>
                    <span className="hidden h-2 w-20 overflow-hidden rounded-full sm:block" style={{ background: viz.meterTrack }} aria-hidden>
                      <span className="block h-full rounded-full" style={{ width: `${(r.clickRate ?? 0) * 100}%`, background: viz.meterFill }} />
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

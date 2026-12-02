/**
 * Chart and dashboard colors, from the InApp palette.
 * The two series share the primary hue at two lightness steps; the chart also ships a data-table view.
 * Text never uses series colors — only the ink tokens. Neutral colors are CSS variables so they follow
 * light/dark mode (globals.css); the orange series colors are the same in both.
 */
export const viz = {
  sent: "#e66239", // primary
  clicked: "#f5a68c", // primary, lighter step
  ink: "var(--viz-ink)",
  inkSecondary: "var(--viz-ink-secondary)",
  grid: "var(--viz-grid)",
  baseline: "var(--viz-baseline)",
  surface: "var(--color-surface)",
  hoverWash: "var(--viz-hover)",
  ringTrack: "var(--viz-ring-track)",
  ringFrom: "#5ee08f",
  ringTo: "#0f8f6f",
};

export const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v * 100)}%`);
export const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: n >= 10_000 ? "compact" : "standard" }).format(n);

/** Signed change vs the previous period. Rates compare in percentage points. */
export function deltaText(now: number | null, prev: number | null, kind: "count" | "rate", period: string): string {
  if (now == null || prev == null) return `No data for previous ${period}`;
  if (kind === "rate") {
    const diff = Math.round((now - prev) * 100);
    return diff === 0 ? `No change vs previous ${period}` : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} pts vs previous ${period}`;
  }
  if (prev === 0) return `None in previous ${period}`;
  const diff = Math.round(((now - prev) / prev) * 100);
  return diff === 0 ? `No change vs previous ${period}` : `${diff > 0 ? "+" : "−"}${Math.abs(diff)}% vs previous ${period}`;
}

/**
 * Chart and dashboard colors, from the InApp palette.
 * The two series share the primary hue at two lightness steps; the chart also ships a data-table view.
 * Text never uses series colors — only the ink tokens.
 */
export const viz = {
  sent: "#e66239", // primary
  clicked: "#f5a68c", // primary, lighter step
  ink: "#171717",
  inkSecondary: "#525252",
  grid: "#e5e5e5",
  baseline: "#d4d4d4",
  surface: "#ffffff",
  hoverWash: "#f5f5f5",
  ringTrack: "#f5f5f5",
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

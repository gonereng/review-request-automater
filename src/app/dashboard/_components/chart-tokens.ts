/**
 * Chart colors (validated: blue/orange pass CVD and normal-vision separation on white;
 * orange is under 3:1 contrast, so charts ship a data-table view).
 * Text never uses series colors — only the ink tokens.
 */
export const viz = {
  sent: "#257de0", // categorical slot 1
  clicked: "#f47230", // categorical slot 2
  meterFill: "#257de0",
  meterTrack: "#cce3fd",
  ink: "#191919",
  inkSecondary: "#666666",
  grid: "#e7e7e7",
  baseline: "#c2c2c2",
  surface: "#ffffff",
  hoverWash: "#f4f4f5",
  deltaUp: "#006c10",
  deltaDown: "#dc3c3d",
};

export const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v * 100)}%`);
export const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: n >= 10_000 ? "compact" : "standard" }).format(n);

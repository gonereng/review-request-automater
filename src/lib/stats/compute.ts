import { DateTime } from "luxon";
import type { Channel, IntakeSource, RequestStatus, SkipReason } from "@/lib/intake/types";

/** The subset of a review request the dashboard needs. */
export interface StatRow {
  createdAt: Date;
  status: RequestStatus;
  skipReason: SkipReason | null;
  channel: Channel | null;
  source: IntakeSource;
  staffName: string | null;
  serviceType: string | null;
  sentAt: Date | null;
  clickedAt: Date | null;
}

export interface Totals {
  added: number;
  sent: number;
  clicked: number;
  pending: number;
  skipped: number;
  failed: number;
  /** clicked / sent, or null when nothing was sent. */
  clickRate: number | null;
}

export interface BreakdownRow {
  key: string;
  sent: number;
  clicked: number;
  clickRate: number | null;
}

export interface SeriesPoint {
  /** Bucket start, ISO date in the business zone (yyyy-MM-dd). */
  date: string;
  sent: number;
  clicked: number;
}

export interface DashboardStats {
  range: { start: Date; end: Date; days: number; bucket: "day" | "week" };
  current: Totals;
  previous: Totals;
  series: SeriesPoint[];
  byChannel: BreakdownRow[];
  byStaff: BreakdownRow[];
  byService: BreakdownRow[];
  bySource: BreakdownRow[];
  skipReasons: { reason: SkipReason; count: number }[];
  /** Median minutes from send to first click, null without clicks. */
  medianMinutesToClick: number | null;
}

export const PERIODS = [7, 30, 90] as const;
export type PeriodDays = (typeof PERIODS)[number];

/**
 * The period is the last `days` calendar days in the business's zone, including today.
 * Rows are grouped by when the customer was added (a cohort): of the customers added in the
 * period, how many were sent a request and how many clicked through to Google.
 */
export function periodBounds(days: number, timezone: string, now: Date) {
  const end = DateTime.fromJSDate(now).setZone(timezone);
  const start = end.startOf("day").minus({ days: days - 1 });
  const prevStart = start.minus({ days });
  return { start: start.toJSDate(), end: now, prevStart: prevStart.toJSDate() };
}

function totals(rows: StatRow[]): Totals {
  const t = { added: rows.length, sent: 0, clicked: 0, pending: 0, skipped: 0, failed: 0 };
  for (const r of rows) {
    if (r.sentAt) t.sent++;
    if (r.sentAt && r.clickedAt) t.clicked++;
    if (r.status === "pending" || r.status === "sending") t.pending++;
    if (r.status === "skipped" || r.status === "cancelled") t.skipped++;
    if (r.status === "failed") t.failed++;
  }
  return { ...t, clickRate: t.sent ? t.clicked / t.sent : null };
}

const OTHER = "Other";

/** Groups sent requests by a key. Keeps the `limit - 1` biggest groups and folds the rest into "Other". */
function breakdown(rows: StatRow[], keyOf: (r: StatRow) => string | null, limit = 8): BreakdownRow[] {
  const groups = new Map<string, { sent: number; clicked: number }>();
  for (const r of rows) {
    if (!r.sentAt) continue;
    const key = keyOf(r)?.trim() || "Not set";
    const g = groups.get(key) ?? { sent: 0, clicked: 0 };
    g.sent++;
    if (r.clickedAt) g.clicked++;
    groups.set(key, g);
  }
  let list = [...groups].map(([key, g]) => ({ key, ...g })).sort((a, b) => b.sent - a.sent || a.key.localeCompare(b.key));
  if (list.length > limit) {
    const rest = list.slice(limit - 1);
    list = [
      ...list.slice(0, limit - 1),
      { key: OTHER, sent: rest.reduce((s, x) => s + x.sent, 0), clicked: rest.reduce((s, x) => s + x.clicked, 0) },
    ];
  }
  return list.map((g) => ({ ...g, clickRate: g.sent ? g.clicked / g.sent : null }));
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function computeStats(rows: StatRow[], opts: { days: number; timezone: string; now: Date }): DashboardStats {
  const { start, end, prevStart } = periodBounds(opts.days, opts.timezone, opts.now);
  const current = rows.filter((r) => r.createdAt >= start && r.createdAt <= end);
  const previous = rows.filter((r) => r.createdAt >= prevStart && r.createdAt < start);

  // Daily columns up to a month; weekly beyond so the chart stays readable.
  const bucket: "day" | "week" = opts.days > 31 ? "week" : "day";
  const bucketStart = (d: Date) => DateTime.fromJSDate(d).setZone(opts.timezone).startOf(bucket);
  const series = new Map<string, SeriesPoint>();
  for (let t = bucketStart(start); t.toJSDate() <= end; t = t.plus({ [bucket + "s"]: 1 })) {
    const date = t.toISODate()!;
    series.set(date, { date, sent: 0, clicked: 0 });
  }
  for (const r of current) {
    if (!r.sentAt) continue;
    const p = series.get(bucketStart(r.createdAt).toISODate()!);
    if (!p) continue;
    p.sent++;
    if (r.clickedAt) p.clicked++;
  }

  const skipCounts = new Map<SkipReason, number>();
  for (const r of current) if (r.status === "skipped" && r.skipReason) skipCounts.set(r.skipReason, (skipCounts.get(r.skipReason) ?? 0) + 1);

  return {
    range: { start, end, days: opts.days, bucket },
    current: totals(current),
    previous: totals(previous),
    series: [...series.values()],
    byChannel: breakdown(current, (r) => (r.channel === "sms" ? "SMS" : r.channel === "email" ? "Email" : null)),
    byStaff: breakdown(current, (r) => r.staffName),
    byService: breakdown(current, (r) => r.serviceType),
    bySource: breakdown(current, (r) => ({ manual: "Manual entry", csv: "CSV import", webhook: "Webhook / API" })[r.source]),
    skipReasons: [...skipCounts].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    medianMinutesToClick: median(
      current.filter((r) => r.sentAt && r.clickedAt).map((r) => (r.clickedAt!.getTime() - r.sentAt!.getTime()) / 60_000),
    ),
  };
}

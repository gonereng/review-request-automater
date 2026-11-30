import { describe, expect, it } from "vitest";
import { computeStats, periodBounds, type StatRow } from "./compute";

const tz = "America/New_York";
const now = new Date("2026-06-30T16:00:00Z"); // 12:00 NY, Tuesday

function row(createdAt: string, o: Partial<StatRow> = {}): StatRow {
  return {
    createdAt: new Date(createdAt),
    status: "sent",
    skipReason: null,
    channel: "sms",
    source: "manual",
    staffName: null,
    serviceType: null,
    sentAt: new Date(createdAt),
    clickedAt: null,
    ...o,
  };
}

describe("periodBounds", () => {
  it("covers the last N calendar days in the business zone", () => {
    const b = periodBounds(7, tz, now);
    expect(b.start.toISOString()).toBe("2026-06-24T04:00:00.000Z"); // June 24 00:00 NY
    expect(b.prevStart.toISOString()).toBe("2026-06-17T04:00:00.000Z");
  });
});

describe("computeStats", () => {
  const clicked = (at: string, minutes: number) => ({ clickedAt: new Date(new Date(at).getTime() + minutes * 60_000) });

  const rows: StatRow[] = [
    row("2026-06-29T15:00:00Z", { ...clicked("2026-06-29T15:00:00Z", 10), staffName: "Mia", serviceType: "Repair" }),
    row("2026-06-29T16:00:00Z", { ...clicked("2026-06-29T16:00:00Z", 30), staffName: "Mia", channel: "email" }),
    row("2026-06-28T15:00:00Z", { staffName: "Leo" }),
    row("2026-06-27T15:00:00Z", { staffName: "Leo" }),
    row("2026-06-30T15:00:00Z", { status: "pending", sentAt: null }),
    row("2026-06-30T15:30:00Z", { status: "skipped", skipReason: "asked_recently", sentAt: null, channel: null }),
    row("2026-06-25T15:00:00Z", { status: "failed", sentAt: null }),
    // previous period
    row("2026-06-20T15:00:00Z", clicked("2026-06-20T15:00:00Z", 5)),
    row("2026-06-19T15:00:00Z"),
    // outside both periods
    row("2026-05-01T15:00:00Z"),
  ];
  const s = computeStats(rows, { days: 7, timezone: tz, now });

  it("counts the funnel for the current period", () => {
    expect(s.current).toEqual({ added: 7, sent: 4, clicked: 2, pending: 1, skipped: 1, failed: 1, clickRate: 0.5 });
    expect(s.previous).toMatchObject({ added: 2, sent: 2, clicked: 1, clickRate: 0.5 });
  });

  it("builds one bucket per day, including empty days", () => {
    expect(s.range.bucket).toBe("day");
    expect(s.series.map((p) => p.date)).toEqual([
      "2026-06-24", "2026-06-25", "2026-06-26", "2026-06-27", "2026-06-28", "2026-06-29", "2026-06-30",
    ]);
    expect(s.series.find((p) => p.date === "2026-06-29")).toEqual({ date: "2026-06-29", sent: 2, clicked: 2 });
  });

  it("breaks down by staff, channel and source", () => {
    expect(s.byStaff).toEqual([
      { key: "Leo", sent: 2, clicked: 0, clickRate: 0 },
      { key: "Mia", sent: 2, clicked: 2, clickRate: 1 },
    ]);
    expect(s.byChannel.map((r) => [r.key, r.sent])).toEqual([["SMS", 3], ["Email", 1]]);
    expect(s.byService.map((r) => r.key)).toEqual(["Not set", "Repair"]);
    expect(s.bySource).toEqual([{ key: "Manual entry", sent: 4, clicked: 2, clickRate: 0.5 }]);
  });

  it("reports skip reasons and median time to click", () => {
    expect(s.skipReasons).toEqual([{ reason: "asked_recently", count: 1 }]);
    expect(s.medianMinutesToClick).toBe(20);
  });

  it("uses weekly buckets for 90 days and folds long tails into Other", () => {
    const many = Array.from({ length: 12 }, (_, i) => row("2026-06-29T15:00:00Z", { staffName: `S${String(i).padStart(2, "0")}` }));
    const w = computeStats(many, { days: 90, timezone: tz, now });
    expect(w.range.bucket).toBe("week");
    expect(w.series.length).toBeGreaterThanOrEqual(13);
    expect(w.byStaff).toHaveLength(8);
    expect(w.byStaff.at(-1)).toMatchObject({ key: "Other", sent: 5 });
  });

  it("has no rate when nothing was sent", () => {
    expect(computeStats([], { days: 30, timezone: tz, now }).current.clickRate).toBeNull();
  });
});

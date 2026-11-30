import Link from "next/link";
import type { Business } from "@/lib/intake/types";
import { SKIP_REASON_TEXT } from "@/lib/intake/present";
import { PERIODS, type DashboardStats } from "@/lib/stats/compute";
import { ActivityChart } from "./activity-chart";
import { compact, pct, viz } from "./chart-tokens";
import { BreakdownTable, Delta, StatTile } from "./stats-ui";

function duration(minutes: number | null) {
  if (minutes == null) return "—";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} days`;
}

export function OverviewView({ business, stats, truncated }: { business: Pick<Business, "name">; stats: DashboardStats; truncated: boolean }) {
  const { current: c, previous: p, range } = stats;
  const period = `${range.days} days`;

  return (
    <div className="space-y-6" style={{ color: viz.ink }}>
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{business.name}</h1>
        {/* Filters: one row, above everything they scope. */}
        <nav className="flex flex-wrap gap-1 text-sm" aria-label="Period">
          {PERIODS.map((d) => (
            <Link
              key={d}
              href={`/dashboard?days=${d}`}
              aria-current={d === range.days ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 ${d === range.days ? "bg-zinc-900 font-medium text-white" : "text-zinc-600 hover:bg-zinc-200/60"}`}
            >
              Last {d} days
            </Link>
          ))}
        </nav>
      </div>

      {truncated && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This period has more requests than the dashboard can load at once, so numbers are partial.
        </p>
      )}

      {c.added === 0 && p.added === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="font-medium">No customers in the last {period}.</p>
          <p className="mt-1 text-sm" style={{ color: viz.inkSecondary }}>
            <Link href="/dashboard/new" className="underline">Add a customer</Link>,{" "}
            <Link href="/dashboard/import" className="underline">import a CSV</Link> or{" "}
            <Link href="/dashboard/api" className="underline">connect the webhook</Link> to start collecting reviews.
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="rounded-lg border border-zinc-200 bg-white p-5">
              <div className="text-sm" style={{ color: viz.inkSecondary }}>
                Click-through to Google
              </div>
              <div className="mt-1 text-5xl font-semibold">{pct(c.clickRate)}</div>
              <div className="mt-2 text-sm">
                <Delta now={c.clickRate} prev={p.clickRate} kind="rate" period={period} />
              </div>
              <p className="mt-4 text-sm" style={{ color: viz.inkSecondary }}>
                {c.sent > 0
                  ? `${compact(c.clicked)} of ${compact(c.sent)} customers who got a request opened your review page.`
                  : "No requests sent in this period yet."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-2">
              <StatTile label="Customers added" value={compact(c.added)}>
                <Delta now={c.added} prev={p.added} kind="count" period={period} />
              </StatTile>
              <StatTile label="Requests sent" value={compact(c.sent)}>
                <Delta now={c.sent} prev={p.sent} kind="count" period={period} />
              </StatTile>
              <StatTile label="Review page visits" value={compact(c.clicked)}>
                <Delta now={c.clicked} prev={p.clicked} kind="count" period={period} />
              </StatTile>
              <StatTile label="Typical time to click" value={duration(stats.medianMinutesToClick)}>
                <span style={{ color: viz.inkSecondary }}>Median, from send to click</span>
              </StatTile>
            </div>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-5">
            <h2 className="font-medium">Requests sent and clicked</h2>
            <p className="mb-3 text-sm" style={{ color: viz.inkSecondary }}>
              By the {range.bucket} the customer was added. The most recent {range.bucket === "day" ? "days fill" : "week fills"} in as
              scheduled requests go out.
            </p>
            <ActivityChart series={stats.series} bucket={range.bucket} />
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <BreakdownTable title="By staff member" rows={stats.byStaff} empty="No requests sent yet." />
            <BreakdownTable title="By service" rows={stats.byService} empty="No requests sent yet." />
            <BreakdownTable title="By channel" rows={stats.byChannel} empty="No requests sent yet." />
            <BreakdownTable title="By source" rows={stats.bySource} empty="No requests sent yet." />
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-5">
            <h2 className="mb-3 font-medium">Not sent (yet)</h2>
            <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-4">
                <dt style={{ color: viz.inkSecondary }}>Scheduled, waiting to send</dt>
                <dd className="tabular-nums">{c.pending}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: viz.inkSecondary }}>Failed to send</dt>
                <dd className="tabular-nums">
                  {c.failed > 0 ? (
                    <Link href="/dashboard/requests" className="underline">
                      {c.failed}
                    </Link>
                  ) : (
                    0
                  )}
                </dd>
              </div>
              {stats.skipReasons.map((s) => (
                <div key={s.reason} className="flex justify-between gap-4">
                  <dt style={{ color: viz.inkSecondary }}>Skipped: {SKIP_REASON_TEXT[s.reason]}</dt>
                  <dd className="tabular-nums">{s.count}</dd>
                </div>
              ))}
            </dl>
          </section>

          <p className="text-xs" style={{ color: viz.inkSecondary }}>
            Numbers cover customers added in the last {period}. “Clicked” means the customer opened your Google review page;
            Google doesn&apos;t report who actually posted a review. Counting real reviews needs a Google Business Profile
            connection.
          </p>
        </>
      )}
    </div>
  );
}

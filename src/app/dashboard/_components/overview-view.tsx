import Link from "next/link";
import type { TrialSummary } from "@/lib/billing/status";
import type { Business, RequestStatus, ReviewRequest } from "@/lib/intake/types";
import { SKIP_REASON_TEXT } from "@/lib/intake/present";
import { PERIODS, type BreakdownRow, type DashboardStats } from "@/lib/stats/compute";
import { ActivityChart } from "./activity-chart";
import { compact, deltaText, pct } from "./chart-tokens";
import { ClickRing } from "./click-ring";
import { Icon } from "./icon";
import { PeriodSelect } from "./period-select";
import { Badge, Chip, ListRow, MetricCard, Panel, StatCard, type Tone } from "./stats-ui";
import { TrialBar } from "./trial-bar";

function duration(minutes: number | null) {
  if (minutes == null) return "—";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} days`;
}

const statusBadge: Record<RequestStatus, { tone: Tone; label: string }> = {
  pending: { tone: "warning", label: "Scheduled" },
  sending: { tone: "info", label: "Sending" },
  sent: { tone: "success", label: "Sent" },
  failed: { tone: "danger", label: "Failed" },
  cancelled: { tone: "neutral", label: "Cancelled" },
  skipped: { tone: "neutral", label: "Skipped" },
};

/** Click-rate badges get a color by how well the rate is doing. */
function rateTone(rate: number | null): Tone {
  if (rate == null) return "neutral";
  if (rate >= 0.4) return "success";
  if (rate >= 0.2) return "warning";
  return "danger";
}

function RankPanel({ title, rows, period }: { title: string; rows: BreakdownRow[]; period: string }) {
  const top = [...rows].sort((a, b) => b.sent - a.sent).slice(0, 5);
  return (
    <Panel title={title} action={<Chip>Last {period}</Chip>}>
      {top.length === 0 ? (
        <p className="px-6 py-8 text-center text-neutral-500">No requests sent yet.</p>
      ) : (
        <ul>
          {top.map((r) => (
            <ListRow
              key={r.key}
              name={r.key}
              detail={
                <>
                  <span className="font-semibold text-neutral-800">{compact(r.sent)} sent</span> • {compact(r.clicked)} clicked
                </>
              }
              end={
                <Badge tone={rateTone(r.clickRate)} outline>
                  {pct(r.clickRate)}
                </Badge>
              }
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function OverviewView({
  business,
  stats,
  recent,
  truncated,
  trial = null,
}: {
  business: Pick<Business, "name" | "timezone">;
  stats: DashboardStats;
  recent: ReviewRequest[];
  truncated: boolean;
  /** Shown while the business is in its free trial. */
  trial?: TrialSummary | null;
}) {
  const { current: c, previous: p, range } = stats;
  const period = `${range.days} days`;
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: business.timezone });
  const channel = (key: string) => stats.byChannel.find((r) => r.key === key);
  const sms = channel("SMS");
  const email = channel("Email");
  const source = (key: string) => stats.bySource.find((r) => r.key === key)?.sent ?? 0;
  const topSkip = stats.skipReasons[0];

  return (
    <div className="space-y-4">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl">Dashboard</h1>
          <p>{business.name}</p>
        </div>
        <PeriodSelect value={range.days} options={PERIODS} />
      </div>

      {trial && <TrialBar trial={trial} timezone={business.timezone} />}

      {truncated && (
        <p className="rounded-md border border-warning/30 bg-warning-subtle/70 px-4 py-2.5 text-amber-900">
          This period has more requests than the dashboard can load at once, so numbers are partial.
        </p>
      )}

      {c.added === 0 && p.added === 0 ? (
        <div className="rounded-md border border-dashed border-neutral-300 bg-surface p-10 text-center">
          <p className="text-base">No customers in the last {period}.</p>
          <p className="mt-1 text-neutral-600">
            <Link href="/dashboard/new" className="text-primary underline">Add a customer</Link>,{" "}
            <Link href="/dashboard/import" className="text-primary underline">import a CSV</Link> or{" "}
            <Link href="/dashboard/api" className="text-primary underline">connect the webhook</Link> to start collecting reviews.
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard tone="primary" icon="users" label="Customers added" value={compact(c.added)} note={deltaText(c.added, p.added, "count", period)} />
            <StatCard tone="success" icon="send" label="Requests sent" value={compact(c.sent)} note={deltaText(c.sent, p.sent, "count", period)} />
            <StatCard tone="info" icon="pointer" label="Review page visits" value={compact(c.clicked)} note={deltaText(c.clicked, p.clicked, "count", period)} />
            <StatCard tone="warning" icon="percent" label="Click-through rate" value={pct(c.clickRate)} note={deltaText(c.clickRate, p.clickRate, "rate", period)} />
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            <MetricCard
              tone="primary"
              icon="clock"
              label="Scheduled to send"
              value={compact(c.pending)}
              footer={c.pending > 0 ? "Go out in the next send window" : "Nothing waiting"}
              href="/dashboard/requests"
            />
            <MetricCard
              tone="danger"
              icon="alert"
              label="Failed to send"
              value={compact(c.failed)}
              footer={c.failed > 0 ? <span className="text-danger">Check the error on each request</span> : "Nothing failed"}
              href="/dashboard/requests"
            />
            <MetricCard
              tone="warning"
              icon="ban"
              label="Skipped"
              value={compact(c.skipped)}
              footer={topSkip ? `Mostly: ${SKIP_REASON_TEXT[topSkip.reason]}` : "Nothing skipped"}
              href="/dashboard/requests"
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <Panel title="Requests sent vs clicked" action={<Chip>By {range.bucket}</Chip>}>
              <div className="flex-1 px-6 pt-5 pb-4">
                <ActivityChart series={stats.series} bucket={range.bucket} />
                <p className="mt-2 text-xs text-neutral-500">
                  By the {range.bucket} the customer was added. The most recent {range.bucket === "day" ? "days fill" : "week fills"} in as scheduled
                  requests go out.
                </p>
              </div>
            </Panel>

            <Panel title="Delivery overview" action={<Chip>Last {period}</Chip>}>
              <div className="flex flex-1 flex-col">
                <div className="px-6 pt-5">
                  <h3>Customers overview</h3>
                  <p className="text-xs text-neutral-500">Typical time from send to click: {duration(stats.medianMinutesToClick)}</p>
                </div>
                <div className="flex flex-1 flex-wrap items-center justify-around gap-6 px-6 py-8">
                  <ClickRing rate={c.clickRate} />
                  <div className="flex divide-x divide-line">
                    {[
                      { label: "Sent by SMS", row: sms, tone: "text-success" },
                      { label: "Sent by email", row: email, tone: "text-primary" },
                    ].map(({ label, row, tone }) => (
                      <div key={label} className="px-6 text-center sm:px-10">
                        <div className="text-3xl tabular-nums">{compact(row?.sent ?? 0)}</div>
                        <div className={`mt-1 mb-2 ${tone}`}>{label}</div>
                        <span className="inline-flex items-center gap-1 rounded bg-success px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Icon name="trendUp" className="size-3" />
                          {pct(row?.clickRate ?? null)} clicked
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mx-1 grid grid-cols-3 divide-x divide-line border-t border-line py-6">
                  {[
                    ["Manual entry", source("Manual entry")],
                    ["CSV import", source("CSV import")],
                    ["Webhook / API", source("Webhook / API")],
                  ].map(([label, value]) => (
                    <div key={label} className="px-2 text-center">
                      <div className="text-2xl font-bold tabular-nums">{compact(value as number)}</div>
                      <div className="mt-1 text-neutral-600">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <RankPanel title="Top staff" rows={stats.byStaff} period={period} />
            <RankPanel title="Top services" rows={stats.byService} period={period} />
            <Panel
              title="Recent requests"
              action={
                <Link href="/dashboard/requests" className="text-xs text-primary underline hover:text-primary-hover">
                  View All
                </Link>
              }
              className="md:col-span-2 xl:col-span-1"
            >
              {recent.length === 0 ? (
                <p className="px-6 py-8 text-center text-neutral-500">No customers yet.</p>
              ) : (
                <ul>
                  {recent.map((r) => {
                    const b = r.clickedAt ? { tone: "success" as Tone, label: "Clicked" } : statusBadge[r.status];
                    return (
                      <ListRow
                        key={r.id}
                        name={r.customerName}
                        detail={
                          <>
                            <span className="font-semibold text-neutral-800">{r.serviceType ?? "Service"}</span> • {fmt.format(r.completedAt)}
                          </>
                        }
                        end={<Badge tone={b.tone}>{b.label}</Badge>}
                      />
                    );
                  })}
                </ul>
              )}
            </Panel>
          </section>

          <p className="pt-2 text-xs text-neutral-500">
            Numbers cover customers added in the last {period}. “Clicked” means the customer opened your Google review page;
            Google doesn&apos;t report who actually posted a review. Counting real reviews needs a Google Business Profile
            connection.
          </p>
        </>
      )}
    </div>
  );
}

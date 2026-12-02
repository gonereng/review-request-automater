import Link from "next/link";
import type { TrialSummary } from "@/lib/billing/status";
import { Icon } from "./icon";

/** Always-visible trial status on the overview: end date, days left and requests used. */
export function TrialBar({ trial, timezone }: { trial: TrialSummary; timezone: string }) {
  const date = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: timezone }).format(trial.endsAt);
  const left = trial.daysLeft === 0 ? "ends today" : `${trial.daysLeft} day${trial.daysLeft === 1 ? "" : "s"} left`;
  const pct = Math.min(100, Math.round((trial.used / trial.limit) * 100));
  const warn = trial.endingSoon;

  return (
    <section
      aria-label="Free trial"
      className={`flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md border px-5 py-4 ${warn ? "border-warning/40 bg-warning-subtle/60" : "border-primary/25 bg-primary/5"}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-md text-white ${warn ? "bg-warning" : "bg-primary"}`}>
          <Icon name="clock" />
        </span>
        <div className="min-w-0">
          <div className="font-medium text-neutral-900">
            Free trial until {date}
          </div>
          <div className={`text-xs ${warn ? "text-amber-800" : "text-neutral-600"}`}>{left}</div>
        </div>
      </div>

      <div className="min-w-48 flex-1">
        <div className="mb-1 flex justify-between text-xs text-neutral-600">
          <span>Trial requests used</span>
          <span className="tabular-nums">
            {trial.used} of {trial.limit}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200" role="meter" aria-valuemin={0} aria-valuemax={trial.limit} aria-valuenow={trial.used} aria-label="Trial requests used">
          <div className={`h-full rounded-full ${pct >= 100 ? "bg-danger" : warn ? "bg-warning" : "bg-primary"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <Link
        href="/dashboard/billing"
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-white hover:bg-primary-hover"
      >
        Choose a plan <Icon name="arrowRight" className="size-3.5" />
      </Link>
    </section>
  );
}

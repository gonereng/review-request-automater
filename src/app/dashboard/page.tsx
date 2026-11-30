import { adminTables } from "@/lib/appwrite/server";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { computeStats, periodBounds, PERIODS, type PeriodDays } from "@/lib/stats/compute";
import { loadStatRows } from "@/lib/stats/load";
import { OverviewView } from "./_components/overview-view";

export const dynamic = "force-dynamic";

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: raw } = await searchParams;
  const days: PeriodDays = PERIODS.find((d) => String(d) === raw) ?? 30;

  const business = await getCurrentBusiness();
  const now = new Date();
  // Load the current and the previous period in one go, for the "vs previous" deltas.
  const { prevStart } = periodBounds(days, business.timezone, now);
  const { rows, truncated } = await loadStatRows(adminTables(), business.id, prevStart);
  const stats = computeStats(rows, { days, timezone: business.timezone, now });

  return <OverviewView business={business} stats={stats} truncated={truncated} />;
}

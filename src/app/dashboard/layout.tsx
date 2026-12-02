import Link from "next/link";
import { findCurrentBusiness } from "@/lib/auth/current-business";
import { requireUser } from "@/lib/auth/session";
import { billingBanner, getBillingStatus } from "@/lib/billing/status";
import { DashboardShell } from "./_components/dashboard-shell";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const current = await findCurrentBusiness();
  const now = new Date();
  const banner = current
    ? billingBanner(await getBillingStatus(current.scope, current.business, now), now, (d) =>
        new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: current.business.timezone }).format(d),
      )
    : null;

  return (
    <DashboardShell
      email={user.email}
      banner={
        banner && (
          <div
            className={`flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-5 py-2.5 ${
              banner.tone === "danger" ? "border-danger/25 bg-danger-subtle/60 text-red-900" : "border-warning/30 bg-warning-subtle/70 text-amber-900"
            }`}
            role="status"
          >
            <span>{banner.text}</span>
            <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
              {banner.cta}
            </Link>
          </div>
        )
      }
    >
      {children}
    </DashboardShell>
  );
}

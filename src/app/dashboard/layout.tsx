import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByOwner } from "@/lib/appwrite/repo";
import { requireUser } from "@/lib/auth/session";
import { billingBanner, getBillingStatus } from "@/lib/billing/status";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/requests", label: "Requests" },
  { href: "/dashboard/new", label: "Add customer" },
  { href: "/dashboard/import", label: "Import CSV" },
  { href: "/dashboard/api", label: "Webhook API" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/billing", label: "Billing" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const business = await getBusinessByOwner(adminTables(), user.$id);
  const now = new Date();
  const banner = business
    ? billingBanner(await getBillingStatus(adminTables(), business, now), now, (d) =>
        new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: business.timezone }).format(d),
      )
    : null;
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="font-semibold">Review Requests</span>
          <nav className="flex flex-wrap gap-4 text-sm">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-zinc-600 hover:text-zinc-900">
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={signOut} className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden max-w-48 truncate text-zinc-500 sm:inline" title={user.email}>
              {user.email}
            </span>
            <button className="text-zinc-600 hover:text-zinc-900">Sign out</button>
          </form>
        </div>
      </header>
      {banner && (
        <div className={banner.tone === "danger" ? "bg-red-50 text-red-900" : "bg-amber-50 text-amber-900"} role="status">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm">
            <span>{banner.text}</span>
            <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
              {banner.cta}
            </Link>
          </div>
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}

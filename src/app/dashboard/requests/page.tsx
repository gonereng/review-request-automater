import Link from "next/link";
import { Icon } from "../_components/icon";
import { listRecentRequests } from "@/lib/appwrite/repo";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { SKIP_REASON_TEXT } from "@/lib/intake/present";
import { canRemoveRequest } from "@/lib/intake/types";
import { RemoveRequestButton } from "./remove-request-button";

export const dynamic = "force-dynamic";

const statusStyle: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  sending: "bg-sky-100 text-sky-800",
  sent: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
  cancelled: "bg-neutral-200 text-neutral-700",
  skipped: "bg-neutral-100 text-neutral-600",
};

export default async function RequestsPage() {
  const { business, scope } = await getCurrentBusiness();
  const requests = await listRecentRequests(scope);
  const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: business.timezone });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Requests</h1>
          <p className="text-sm text-neutral-600">
            Requests go out {business.delayHours}h after service, between {business.sendWindowStart}:00 and {business.sendWindowEnd}:00 (
            {business.timezone}).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/import"
            className="inline-flex items-center gap-2 rounded-md border border-primary bg-surface px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10"
          >
            <Icon name="upload" />
            Import CSV
          </Link>
          <Link
            href="/dashboard/new"
            className="inline-flex items-center gap-2 rounded-md border border-primary bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Icon name="plus" />
            Add customer
          </Link>
        </div>
      </div>

      {requests.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 bg-surface p-8 text-center text-neutral-600">
          No customers yet. Add one, import a CSV, or connect the webhook.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Service</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Send</th>
                <th className="px-4 py-2">Source</th>
                <th className="px-4 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {requests.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">
                    <div className="font-medium">{r.customerName}</div>
                    <div className="text-xs text-neutral-500">{[r.phone, r.email].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{fmt.format(r.completedAt)}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[r.status]}`}>{r.status}</span>
                    {r.skipReason && <div className="mt-1 text-xs text-neutral-500">{SKIP_REASON_TEXT[r.skipReason]}</div>}
                    {r.error && r.status !== "sent" && (
                      <div className="mt-1 max-w-xs truncate text-xs text-red-700" title={r.error}>
                        {r.status === "pending" ? `Retrying: ${r.error}` : r.error}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {r.sentAt ? (
                      <>
                        {r.channel?.toUpperCase()} sent {fmt.format(r.sentAt)}
                        {r.clickedAt && <div className="text-xs font-medium text-emerald-700">Clicked {fmt.format(r.clickedAt)}</div>}
                      </>
                    ) : r.sendAt ? (
                      `${r.channel?.toUpperCase()} · ${fmt.format(r.sendAt)}`
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2 text-neutral-500">{r.source}</td>
                  <td className="px-4 py-2 text-right">
                    {canRemoveRequest(r.status) && <RemoveRequestButton id={r.id} name={r.customerName} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

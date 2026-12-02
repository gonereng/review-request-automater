import Link from "next/link";
import { headers } from "next/headers";
import { listApiKeys } from "@/lib/auth/api-keys";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { revokeApiKeyAction } from "../actions";
import { ApiKeyGenerator } from "./api-key-generator";
import { RevokeButton } from "./revoke-button";

export const dynamic = "force-dynamic";

export default async function ApiPage() {
  const { business, scope } = await getCurrentBusiness();
  const keys = await listApiKeys(scope);
  const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: business.timezone });
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const example = `curl -X POST ${base}/api/v1/events \\
  -H "Authorization: Bearer rra_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "customerName": "Ann Lee",
    "phone": "+12125550142",
    "smsConsent": true,
    "completedAt": "2026-06-10T14:30:00-04:00",
    "externalId": "INV-1042"
  }'`;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl">Webhook API</h1>
        <p className="text-sm text-neutral-600">
          Send completed services from any system, or connect it with Zapier, Make or n8n using a “Webhook / HTTP request” step.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/docs" className="font-medium text-primary underline underline-offset-2">
            Read the integration guides
          </Link>{" "}
          <span className="text-neutral-500">(including the n8n node and a ready-made workflow)</span>
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-medium">API keys</h2>
        {keys.length > 0 && (
          <ul className="divide-y divide-neutral-100 rounded-md border border-line bg-surface">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{k.name}</div>
                  <div className="text-xs text-neutral-500">
                    <span className="font-mono">{k.displayPrefix}…</span> · created {fmt.format(k.createdAt)} ·{" "}
                    {k.lastUsedAt ? `last used ${fmt.format(k.lastUsedAt)}` : "never used"}
                  </div>
                </div>
                <form action={revokeApiKeyAction}>
                  <input type="hidden" name="keyId" value={k.id} />
                  <RevokeButton name={k.name} />
                </form>
              </li>
            ))}
          </ul>
        )}
        <ApiKeyGenerator />
        <p className="text-xs text-neutral-500">Revoking a key stops it immediately. Anything still using it gets 401 errors.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Send an event</h2>
        <pre className="overflow-x-auto rounded-md bg-neutral-900 p-4 text-xs text-neutral-100">{example}</pre>
        <table className="w-full text-left text-sm">
          <tbody className="divide-y divide-neutral-200">
            {[
              ["customerName", "required", "Customer's name"],
              ["phone / email", "one required", "Phone in any format (default country from your settings)"],
              ["smsConsent", "optional", "true if the customer agreed to texts. Without it we use email."],
              ["completedAt", "optional", "ISO 8601. Defaults to now. Without an offset, your business time zone is used."],
              ["externalId", "recommended", "Your job/invoice ID. Re-sending it is safe: it’s ignored as a duplicate."],
              ["staffName, serviceType", "optional", "Shown on the dashboard"],
            ].map(([f, req, desc]) => (
              <tr key={f}>
                <td className="py-2 pr-4 font-mono text-xs">{f}</td>
                <td className="py-2 pr-4 text-neutral-500">{req}</td>
                <td className="py-2">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-neutral-600">
          For bulk sends, post <code className="font-mono text-xs">{`{ "events": [ … ] }`}</code> with up to 100 events. Responses:{" "}
          <code className="font-mono text-xs">201</code> scheduled/skipped, <code className="font-mono text-xs">200</code> duplicate,{" "}
          <code className="font-mono text-xs">422</code> invalid, <code className="font-mono text-xs">401</code> bad key.
        </p>
      </section>
    </div>
  );
}

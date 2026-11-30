import { headers } from "next/headers";
import { ApiKeyGenerator } from "./api-key-generator";

export default async function ApiPage() {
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
        <h1 className="text-2xl font-semibold">Webhook API</h1>
        <p className="text-sm text-zinc-600">
          Send completed services from any system, or connect it with Zapier, Make or n8n using a “Webhook / HTTP request” step.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-medium">API keys</h2>
        <ApiKeyGenerator />
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Send an event</h2>
        <pre className="overflow-x-auto rounded-lg bg-zinc-900 p-4 text-xs text-zinc-100">{example}</pre>
        <table className="w-full text-left text-sm">
          <tbody className="divide-y divide-zinc-200">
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
                <td className="py-2 pr-4 text-zinc-500">{req}</td>
                <td className="py-2">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-zinc-600">
          For bulk sends, post <code className="font-mono text-xs">{`{ "events": [ … ] }`}</code> with up to 100 events. Responses:{" "}
          <code className="font-mono text-xs">201</code> scheduled/skipped, <code className="font-mono text-xs">200</code> duplicate,{" "}
          <code className="font-mono text-xs">422</code> invalid, <code className="font-mono text-xs">401</code> bad key.
        </p>
      </section>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { importCsv, previewCsv } from "../actions";

type Preview = Awaited<ReturnType<typeof previewCsv>>;
type Imported = Awaited<ReturnType<typeof importCsv>>;

const FIELD_LABELS: Record<string, string> = {
  customerName: "Name",
  phone: "Phone",
  email: "Email",
  smsConsent: "SMS consent",
  completedAt: "Completed",
  externalId: "External ID",
  staffName: "Staff",
  serviceType: "Service",
};

export function CsvImporter() {
  const [text, setText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [imported, setImported] = useState<Imported | null>(null);
  const [busy, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    setPreview(null);
    setImported(null);
    if (!file) return;
    const content = await file.text();
    setText(content);
    setFileName(file.name);
    startTransition(async () => setPreview(await previewCsv(content)));
  }

  const validCount = preview?.rows.filter((r) => r.errors.length === 0).length ?? 0;
  const invalidRows = preview?.rows.filter((r) => r.errors.length > 0) ?? [];

  return (
    <div className="space-y-6">
      <label className="block rounded-lg border-2 border-dashed border-zinc-300 bg-white p-8 text-center hover:border-zinc-400">
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        <span className="text-zinc-700">{fileName || "Choose a CSV file"}</span>
        <span className="mt-1 block text-xs text-zinc-500">Up to 2,000 rows</span>
      </label>

      {busy && <p className="text-sm text-zinc-600">Working…</p>}

      {preview && !imported && (
        <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
          {preview.fileErrors.length > 0 ? (
            <ul className="list-inside list-disc text-sm text-red-700">
              {preview.fileErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : (
            <>
              <div className="text-sm">
                <h2 className="mb-2 font-medium">Detected columns</h2>
                <ul className="flex flex-wrap gap-2">
                  {Object.entries(preview.mapping).map(([field, header]) => (
                    <li key={field} className="rounded bg-zinc-100 px-2 py-1">
                      {FIELD_LABELS[field]} ← <span className="font-mono">{header}</span>
                    </li>
                  ))}
                </ul>
                {preview.unmappedHeaders.length > 0 && (
                  <p className="mt-2 text-xs text-zinc-500">Ignored: {preview.unmappedHeaders.join(", ")}</p>
                )}
              </div>

              <p className="text-sm">
                <b>{validCount}</b> of {preview.rows.length} rows look good.
                {invalidRows.length > 0 && ` ${invalidRows.length} will be skipped:`}
              </p>
              {invalidRows.length > 0 && <RowErrors rows={invalidRows.map((r) => ({ line: r.line, name: r.customerName, errors: r.errors }))} />}
              <p className="text-xs text-zinc-500">
                On import we also skip duplicates, customers asked recently and services older than 30 days.
              </p>

              <button
                disabled={busy || validCount === 0}
                onClick={() => startTransition(async () => setImported(await importCsv(text!)))}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
              >
                Import {validCount} rows
              </button>
            </>
          )}
        </section>
      )}

      {imported?.summary && (
        <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
          <h2 className="font-medium">Import finished</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {(["scheduled", "skipped", "duplicate", "invalid"] as const).map((k) => (
              <div key={k} className="rounded bg-zinc-50 p-3">
                <dt className="text-xs uppercase text-zinc-500">{k}</dt>
                <dd className="text-xl font-semibold">{imported.summary![k]}</dd>
              </div>
            ))}
          </dl>
          <RowErrors
            rows={imported.results
              .filter((r) => r.status === "invalid" || r.status === "skipped")
              .map((r) => ({
                line: r.line,
                name: r.customerName,
                errors: r.status === "invalid" ? r.errors : r.status === "skipped" ? [r.message] : [],
              }))}
          />
        </section>
      )}
      {imported?.fileErrors.length ? <p className="text-sm text-red-700">{imported.fileErrors.join(" ")}</p> : null}
    </div>
  );
}

function RowErrors({ rows }: { rows: { line: number; name: string; errors: string[] }[] }) {
  if (!rows.length) return null;
  return (
    <div className="max-h-72 overflow-auto rounded border border-zinc-200">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-zinc-50 text-xs uppercase text-zinc-500">
          <tr>
            <th className="px-3 py-1.5">Line</th>
            <th className="px-3 py-1.5">Name</th>
            <th className="px-3 py-1.5">Reason</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((r) => (
            <tr key={r.line}>
              <td className="px-3 py-1.5 text-zinc-500">{r.line}</td>
              <td className="px-3 py-1.5">{r.name || "—"}</td>
              <td className="px-3 py-1.5 text-zinc-700">{r.errors.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

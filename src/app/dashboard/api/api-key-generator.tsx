"use client";

import { useState, useTransition } from "react";
import { generateApiKey } from "../actions";

export function ApiKeyGenerator() {
  const [name, setName] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [busy, start] = useTransition();

  return (
    <div className="space-y-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Key name, e.g. Zapier"
          className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        <button
          disabled={busy}
          onClick={() => start(async () => setKey(await generateApiKey(name)))}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Create key
        </button>
      </div>
      {key && (
        <div className="space-y-1 text-sm">
          <p className="text-amber-800">Copy this key now. It won&apos;t be shown again.</p>
          <code className="block break-all rounded bg-neutral-100 p-2 font-mono text-xs">{key}</code>
        </div>
      )}
    </div>
  );
}

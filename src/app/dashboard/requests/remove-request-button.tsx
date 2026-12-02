"use client";

import { useTransition } from "react";
import { removeRequestAction } from "../actions";
import { Icon } from "../_components/icon";

export function RemoveRequestButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Remove the review request for ${name}? It won't be sent.`)) return;
        start(async () => {
          const result = await removeRequestAction(id);
          if (result === "already_sent") window.alert(`The request for ${name} has already gone out, so it can't be removed anymore.`);
        });
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 py-1 text-xs text-neutral-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
      aria-label={`Remove request for ${name}`}
    >
      <Icon name="close" className="size-3.5" />
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

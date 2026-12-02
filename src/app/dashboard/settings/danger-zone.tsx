"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, type DeleteAccountState } from "./actions";

const input = "w-full rounded-md border border-neutral-300 bg-surface px-3 py-2 text-base focus:border-danger focus:outline-none";

export function DangerZone({ businessName, hasSubscription }: { businessName: string; hasSubscription: boolean }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(deleteAccountAction, null);
  const matches = typed.trim().toLowerCase() === businessName.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium text-neutral-900">Delete account</h3>
        <p className="mt-1 text-sm text-neutral-600">This permanently deletes, and can&apos;t be undone:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-600 marker:text-neutral-400">
          <li>
            your business <b className="text-neutral-800">{businessName}</b> and all its settings and message texts;
          </li>
          <li>all customers and review requests. Scheduled requests will not be sent;</li>
          <li>your API keys, so connected integrations (Zapier, webhooks) stop working;</li>
          <li>your login. You&apos;ll be signed out everywhere.</li>
        </ul>
        {hasSubscription && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            Your subscription is cancelled immediately. There are no further charges, and the current month isn&apos;t refunded. Invoices remain available
            from Stripe as required by law.
          </p>
        )}
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border border-danger/60 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Delete account…
        </button>
      ) : (
        <form action={action} className="space-y-3 rounded-md border border-danger/40 bg-red-50/50 p-4">
          <label className="block space-y-1">
            <span className="text-sm text-neutral-800">
              To confirm, type <b>{businessName}</b> below.
            </span>
            <input
              name="confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
              aria-describedby="delete-error"
              className={input}
            />
          </label>
          {state?.error && (
            <p id="delete-error" role="alert" className="text-sm text-red-700">
              {state.error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              disabled={!matches || pending}
              className="rounded-md bg-danger px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "Deleting…" : "Permanently delete account"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setTyped("");
              }}
              className="rounded-md px-4 py-2 text-sm text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

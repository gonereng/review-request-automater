"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addManualEvent, type ManualState } from "../actions";

const input = "w-full rounded-md border border-neutral-300 bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none";

export function ManualEntryForm() {
  const [state, action, pending] = useActionState<ManualState, FormData>(addManualEvent, null);
  const [when, setWhen] = useState<"now" | "earlier">("now");
  const formRef = useRef<HTMLFormElement>(null);
  const result = state?.result;

  // Clear the form after a successful entry so the next customer can be typed right away.
  useEffect(() => {
    if (result && result.status !== "invalid") {
      formRef.current?.reset();
      setWhen("now");
    }
  }, [result]);

  return (
    <form ref={formRef} action={action} className="space-y-4 rounded-md border border-line bg-surface p-5">
      {result && <ResultBanner result={result} name={state?.customerName} />}

      <label className="block space-y-1">
        <span className="text-sm font-medium">Customer name</span>
        <input name="customerName" required maxLength={120} autoComplete="off" className={input} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Mobile phone</span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="off" className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input name="email" type="email" autoComplete="off" className={input} />
        </label>
      </div>
      <p className="-mt-2 text-xs text-neutral-500">At least one is required. SMS is used when there&apos;s consent, otherwise email.</p>

      <label className="flex items-start gap-2 text-sm">
        <input name="smsConsent" type="checkbox" className="mt-0.5 size-4" />
        <span>Customer agreed to receive a text message</span>
      </label>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Service completed</legend>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="when" value="now" checked={when === "now"} onChange={() => setWhen("now")} /> Just now
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="when" value="earlier" checked={when === "earlier"} onChange={() => setWhen("earlier")} /> Earlier
          </label>
        </div>
        {when === "earlier" && <input name="completedAt" type="datetime-local" required className={input} />}
      </fieldset>

      <details className="text-sm">
        <summary className="cursor-pointer text-neutral-600">Optional details</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium">Staff member</span>
            <input name="staffName" maxLength={100} className={input} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">Service type</span>
            <input name="serviceType" maxLength={100} className={input} />
          </label>
        </div>
      </details>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-primary-hover disabled:opacity-50"
      >
        {pending ? "Saving…" : "Schedule review request"}
      </button>
    </form>
  );
}

function ResultBanner({ result, name }: { result: NonNullable<ManualState>["result"]; name?: string }) {
  if (!result) return null;
  const box = "rounded-md px-3 py-2 text-sm";
  switch (result.status) {
    case "scheduled":
      return (
        <div className={`${box} bg-emerald-50 text-emerald-800`}>
          ✓ {result.channel?.toUpperCase()} to {name} scheduled for {new Date(result.sendAt!).toLocaleString()}.
        </div>
      );
    case "skipped":
      return <div className={`${box} bg-amber-50 text-amber-800`}>Saved {name}, but no request will be sent: {result.message}.</div>;
    case "duplicate":
      return <div className={`${box} bg-neutral-100 text-neutral-700`}>{name} was already added for this service.</div>;
    case "invalid":
      return (
        <div className={`${box} bg-red-50 text-red-800`}>
          <ul className="list-inside list-disc">
            {result.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      );
  }
}

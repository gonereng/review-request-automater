"use client";

import { useActionState, useEffect, useState } from "react";
import { FormError, inputClass, primaryButton } from "../auth/_components/auth-shell";
import { PREFILL_KEY } from "@/lib/tools/review-link";
import { createBusinessAction, type OnboardingState } from "./actions";

export function OnboardingForm({
  countries,
  defaultCountry,
  timezones,
}: {
  countries: { code: string; name: string }[];
  defaultCountry: string;
  timezones: string[];
}) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createBusinessAction, null);
  const [timezone, setTimezone] = useState("America/New_York");
  const [reviewUrl, setReviewUrl] = useState("");

  // A link made with the free review link tool before signing up.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFILL_KEY);
      if (saved?.startsWith("https://")) setReviewUrl((current) => current || saved);
    } catch {
      /* storage blocked */
    }
  }, []);

  // The browser knows the user's time zone; the server doesn't.
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && timezones.includes(tz)) setTimezone(tz);
  }, [timezones]);

  return (
    <form action={action} className="space-y-4">
      <FormError message={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Business name</span>
        <input name="name" required maxLength={120} placeholder="Joe's Plumbing" className={inputClass} />
        <span className="text-xs text-neutral-500">Shown to customers in texts and emails</span>
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Google review link</span>
        <input
          name="googleReviewUrl"
          type="url"
          required
          value={reviewUrl}
          onChange={(e) => setReviewUrl(e.target.value)}
          placeholder="https://g.page/r/…/review"
          className={inputClass}
        />
      </label>
      <details className="-mt-2 text-xs text-neutral-600">
        <summary className="cursor-pointer">Where do I find this?</summary>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Search for your business on Google while signed in as the owner.</li>
          <li>In your Business Profile, choose “Ask for reviews” (or “Read reviews” → “Get more reviews”).</li>
          <li>Copy the link and paste it here.</li>
        </ol>
        <p className="mt-2">
          Or use our{" "}
          <a href="/tools/google-review-link" target="_blank" className="text-primary underline underline-offset-2">
            free review link generator
          </a>
          .
        </p>
      </details>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Country</span>
          <select name="country" defaultValue={defaultCountry} className={inputClass}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Time zone</span>
          <select name="timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass}>
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="-mt-2 text-xs text-neutral-500">
        Requests go out 24 hours after a service, between 9:00 and 20:00 your time. You can change this later.
      </p>

      <button disabled={pending} className={primaryButton}>
        {pending ? "Saving…" : "Continue to dashboard"}
      </button>
    </form>
  );
}

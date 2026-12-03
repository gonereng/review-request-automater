"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "../_components/icon";
import { rotateWidgetKey, saveWidgetPlace, setWidgetEnabled, type WidgetState } from "./actions";

const input = "w-full rounded-md border border-neutral-300 bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none";
const button = "rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50";
const ghost = "rounded-md border border-neutral-300 bg-surface px-3 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50";

type Layout = "cards" | "list" | "badge";
type Theme = "light" | "dark" | "auto";

declare global {
  interface Window {
    ReviewRequestsWidget?: { init(): void };
  }
}

function Card({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 font-medium">
        <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{step}</span>
        {title}
      </h2>
      <div className="mt-4 space-y-3 text-sm">{children}</div>
    </section>
  );
}

function Status({ state }: { state: WidgetState }) {
  return (
    <span aria-live="polite" className="text-sm">
      {state?.ok && <span className="text-emerald-700">✓ Saved</span>}
      {state?.error && <span className="text-red-700">{state.error}</span>}
    </span>
  );
}

interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
}

function PlacePicker({ placeId, suggested, searchEnabled }: { placeId: string | null; suggested: string | null; searchEnabled: boolean }) {
  const [state, action, pending] = useActionState(saveWidgetPlace, null);
  const [value, setValue] = useState(placeId ?? suggested ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function search() {
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch("/api/tools/places", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      const data = (await res.json()) as { places?: PlaceResult[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Search failed.");
      setResults(data.places ?? []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <>
      {placeId ? (
        <p>
          Connected to Place ID <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs break-all">{placeId}</code>{" "}
          <a
            href={`https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-2"
          >
            Check it on Google Maps <Icon name="external" className="size-3.5" />
          </a>
        </p>
      ) : (
        <p className="text-neutral-600">Which Google listing should the widget show?</p>
      )}

      {searchEnabled && (
        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), query.trim().length >= 3 && search())}
              placeholder="Business name and city"
              aria-label="Search for your business"
              className={input}
            />
            <button type="button" onClick={search} disabled={searching || query.trim().length < 3} className={`${ghost} shrink-0`}>
              {searching ? "Searching…" : "Search"}
            </button>
          </div>
          {searchError && <p className="text-red-700">{searchError}</p>}
          {results && (
            <ul className="divide-y divide-neutral-100 rounded-md border border-line">
              {results.length === 0 && <li className="px-3 py-2 text-neutral-500">No matches. Try adding the city, or paste your Place ID below.</li>}
              {results.map((r) => (
                <li key={r.placeId}>
                  <button
                    type="button"
                    onClick={() => {
                      setValue(r.placeId);
                      setResults(null);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-neutral-50"
                  >
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-neutral-500">{r.address}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form action={action} className="space-y-2">
        <label className="block space-y-1">
          <span className="font-medium">Place ID</span>
          <input name="place" value={value} onChange={(e) => setValue(e.target.value)} placeholder="ChIJ… or a review link that contains it" className={input} />
          <span className="block text-xs text-neutral-500">
            {suggested && !placeId ? "Filled in from your Google review link. " : ""}
            Not sure?{" "}
            <a href="/tools/google-review-link" target="_blank" className="underline">
              Find your Place ID
            </a>
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={pending || !value.trim() || value.trim() === placeId} className={button}>
            {pending ? "Saving…" : placeId ? "Change listing" : "Use this listing"}
          </button>
          <Status state={state} />
        </div>
      </form>
    </>
  );
}

function snippet(appUrl: string, key: string, layout: Layout, theme: Theme, lang: string) {
  const attrs = [`data-review-widget="${key}"`, `data-layout="${layout}"`, `data-theme="${theme}"`, ...(lang !== "en" ? [`data-lang="${lang}"`] : [])];
  return `<div ${attrs.join(" ")}></div>\n<script src="${appUrl}/widget.js" defer></script>`;
}

/** Loads the real embed script from this app and renders the widget, exactly as visitors see it. */
function Preview({ widgetKey, layout, theme, lang }: { widgetKey: string; layout: Layout; theme: Theme; lang: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    host.innerHTML = "";
    const div = document.createElement("div");
    div.setAttribute("data-review-widget", widgetKey);
    div.setAttribute("data-layout", layout);
    div.setAttribute("data-theme", theme);
    div.setAttribute("data-lang", lang);
    host.appendChild(div);
    if (window.ReviewRequestsWidget) window.ReviewRequestsWidget.init();
    else if (!document.querySelector("script[data-rr-preview]")) {
      const s = document.createElement("script");
      s.src = "/widget.js";
      s.defer = true;
      s.setAttribute("data-rr-preview", "1");
      document.body.appendChild(s);
    }
  }, [widgetKey, layout, theme, lang]);
  return <div ref={ref} className={`rounded-md p-4 ${theme === "dark" ? "bg-neutral-900" : "bg-neutral-50"}`} />;
}

export function WidgetSetup(props: {
  placeId: string | null;
  suggestedPlaceId: string | null;
  enabled: boolean;
  widgetKey: string | null;
  appUrl: string;
  searchEnabled: boolean;
  reviewsEnabled: boolean;
  usage: { used: number; limit: number | null; canShowReviews: boolean };
}) {
  const [layout, setLayout] = useState<Layout>("cards");
  const [theme, setTheme] = useState<Theme>("light");
  const [lang, setLang] = useState("en");
  const [preview, setPreview] = useState<{ layout: Layout; theme: Theme; lang: string } | null>(null);
  const [toggleState, setToggleState] = useState<WidgetState>(null);
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const code = props.widgetKey ? snippet(props.appUrl, props.widgetKey, layout, theme, lang) : "";
  const { used, limit, canShowReviews } = props.usage;

  return (
    <div className="space-y-5">
      {!props.reviewsEnabled && (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Google reviews aren&apos;t set up on this server yet (GOOGLE_PLACES_API_KEY is missing), so the widget shows only your &ldquo;Review us on
          Google&rdquo; button.
        </p>
      )}

      <Card step={1} title="Your Google listing">
        <PlacePicker placeId={props.placeId} suggested={props.suggestedPlaceId} searchEnabled={props.searchEnabled} />
      </Card>

      <Card step={2} title="Turn it on">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={pending || (!props.enabled && !props.placeId)}
            onClick={() => startTransition(async () => setToggleState(await setWidgetEnabled(!props.enabled)))}
            className={props.enabled ? ghost : button}
          >
            {pending ? "Saving…" : props.enabled ? "Turn widget off" : "Turn widget on"}
          </button>
          <span className={props.enabled ? "text-emerald-700" : "text-neutral-500"}>{props.enabled ? "● On" : "Off"}</span>
          <Status state={toggleState} />
        </div>
        <p className="text-neutral-600">Turning it off hides the widget everywhere it&apos;s embedded, without changing your website.</p>
      </Card>

      <Card step={3} title="Add it to your website">
        {!props.widgetKey || !props.enabled ? (
          <p className="text-neutral-500">Turn the widget on to get your embed code.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="font-medium">Layout</span>
                <select value={layout} onChange={(e) => setLayout(e.target.value as Layout)} className={input}>
                  <option value="cards">Cards</option>
                  <option value="list">List</option>
                  <option value="badge">Rating badge</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Colors</span>
                <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className={input}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Match visitor&apos;s device</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Review language</span>
                <select value={lang} onChange={(e) => setLang(e.target.value)} className={input}>
                  {[
                    ["en", "English"],
                    ["es", "Spanish"],
                    ["fr", "French"],
                    ["de", "German"],
                    ["it", "Italian"],
                    ["nl", "Dutch"],
                    ["pt-BR", "Portuguese (Brazil)"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-xs text-neutral-500">Google translates reviews into this language and notes it on each translated review.</p>

            <div className="overflow-hidden rounded-md bg-neutral-900">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <span className="text-xs text-neutral-400">Embed code</span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                >
                  <Icon name={copied ? "check" : "copy"} className="size-3.5" /> {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 text-xs text-neutral-100">{code}</pre>
            </div>
            <p className="text-neutral-600">
              Paste it where the widget should appear: an &ldquo;HTML&rdquo; or &ldquo;Embed code&rdquo; block in WordPress, Wix, Squarespace or
              Webflow, or straight into your page&apos;s HTML.
            </p>

            <div className="space-y-2 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setPreview({ layout, theme, lang })} className={ghost}>
                  {preview ? "Refresh preview" : "Show preview"}
                </button>
                <span className="text-xs text-neutral-500">Each preview counts as one view.</span>
              </div>
              {preview && props.widgetKey && <Preview widgetKey={props.widgetKey} {...preview} />}
            </div>
          </>
        )}
      </Card>

      <section className="rounded-md border border-line bg-surface p-5 text-sm">
        <h2 className="font-medium">Views this month</h2>
        {canShowReviews ? (
          <>
            <p className="mt-2 text-2xl font-semibold">
              {used.toLocaleString()}
              {limit !== null && <span className="text-base font-normal text-neutral-500"> of {limit.toLocaleString()}</span>}
            </p>
            {limit !== null && (
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-100">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }} />
              </div>
            )}
          </>
        ) : (
          <p className="mt-2 text-neutral-600">Your plan is inactive, so the widget shows only your &ldquo;Review us on Google&rdquo; button.</p>
        )}
        <p className="mt-3 text-neutral-600">
          Reviews load fresh from Google each time the widget appears on screen, as Google requires. After your monthly views are used up, the
          widget switches to just your &ldquo;Review us on Google&rdquo; button until next month. Search engine crawlers don&apos;t use up views.
        </p>
      </section>

      {props.enabled && props.widgetKey && (
        <details className="text-sm text-neutral-600">
          <summary className="cursor-pointer font-medium text-neutral-800">More options</summary>
          <div className="mt-3 space-y-2">
            <p>
              Showing the widget on a site it shouldn&apos;t be on? Get a new embed code. The old one stops working immediately, so update your
              website afterwards.
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (confirm("Get a new embed code? The current one stops working right away.")) startTransition(async () => setToggleState(await rotateWidgetKey()));
              }}
              className={ghost}
            >
              Get a new embed code
            </button>
          </div>
        </details>
      )}
    </div>
  );
}

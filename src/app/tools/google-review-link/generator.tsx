"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { parseReviewInput, PLACE_ID_FINDER, PREFILL_KEY, reviewLinkForPlaceId, REVIEW_INPUT_ERRORS } from "@/lib/tools/review-link";

type Place = { placeId: string; name: string; address: string };
type Picked = { link: string; name?: string };


const QR_COLORS = [
  { id: "black", label: "Black", value: "#111111" },
  { id: "brand", label: "Orange", value: "#c94f29" },
  { id: "blue", label: "Blue", value: "#1a56db" },
] as const;
const QR_MARGIN = 4; // quiet zone in modules, as the QR spec asks for

const input =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[15px] text-white placeholder:text-neutral-500 outline-none transition focus:border-primary/60 focus:bg-white/[0.06]";
const ghostButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/[0.08]";

/** Dark modules of a QR code as one SVG path (1 unit = 1 module). */
function qrPath(qr: QRCode.QRCode): string {
  const n = qr.modules.size;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) d += `M${c + QR_MARGIN} ${r + QR_MARGIN}h1v1h-1z`;
  return d;
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={ghostButton}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the text is selectable */
        }
      }}
    >
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Copied" : label}
    </button>
  );
}

export function ReviewLinkGenerator({ searchEnabled, signedIn }: { searchEnabled: boolean; signedIn: boolean }) {
  const [mode, setMode] = useState<"search" | "paste">(searchEnabled ? "search" : "paste");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Picked | null>(null);
  const [pasted, setPasted] = useState("");
  const [color, setColor] = useState<(typeof QR_COLORS)[number]["value"]>(QR_COLORS[0].value);

  const parsed = useMemo(() => parseReviewInput(pasted), [pasted]);
  const picked: Picked | null = mode === "search" ? selected : parsed.kind === "ok" ? { link: parsed.link } : null;
  const qr = useMemo(() => (picked ? QRCode.create(picked.link, { errorCorrectionLevel: "M" }) : null), [picked?.link]); // eslint-disable-line react-hooks/exhaustive-deps
  const viewBox = qr ? qr.modules.size + QR_MARGIN * 2 : 0;
  const path = useMemo(() => (qr ? qrPath(qr) : ""), [qr]);

  async function search(e: FormEvent) {
    e.preventDefault();
    setSearching(true);
    setSearchError(null);
    setSelected(null);
    try {
      const res = await fetch("/api/tools/places", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      const data = (await res.json()) as { places?: Place[]; error?: string };
      if (!res.ok) throw new Error(data.error || "Search failed.");
      setResults(data.places ?? []);
    } catch (err) {
      setResults(null);
      setSearchError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  function svgMarkup() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBox} ${viewBox}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path d="${path}" fill="${color}"/></svg>`;
  }

  function downloadPng() {
    if (!qr) return;
    const scale = Math.floor(1200 / viewBox);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = viewBox * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    const n = qr.modules.size;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) ctx.fillRect((c + QR_MARGIN) * scale, (r + QR_MARGIN) * scale, scale, scale);
    download(canvas.toDataURL("image/png"), "google-review-qr-code.png");
  }

  function downloadSvg() {
    const url = URL.createObjectURL(new Blob([svgMarkup()], { type: "image/svg+xml" }));
    download(url, "google-review-qr-code.svg");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function rememberForSignup() {
    if (!picked) return;
    try {
      localStorage.setItem(PREFILL_KEY, picked.link);
    } catch {
      /* storage blocked: onboarding just starts empty */
    }
  }

  const smsText = picked
    ? `Thanks for choosing ${picked.name ?? "us"}! Would you take 30 seconds to leave us a Google review? ${picked.link}`
    : "";

  return (
    <div className="rounded-2xl border border-white/10 bg-[#110f0e]/90 p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)] backdrop-blur sm:p-7">
      {searchEnabled && (
        <div role="tablist" aria-label="How to find your business" className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 text-sm">
          {(
            [
              ["search", "Search by name"],
              ["paste", "Paste Place ID or link"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`rounded-lg px-3 py-2 font-medium transition ${mode === id ? "bg-primary text-white" : "text-neutral-300 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {mode === "search" ? (
        <div className="space-y-3">
          <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="rl-query">
              Business name and city
            </label>
            <input
              id="rl-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Business name and city, e.g. Joe's Plumbing Austin"
              className={input}
              minLength={3}
              maxLength={200}
              required
            />
            <button
              type="submit"
              disabled={searching}
              className="lp-glow inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:bg-primary-hover disabled:opacity-60"
            >
              <Icon name="search" />
              {searching ? "Searching…" : "Find my business"}
            </button>
          </form>
          {searchError && <p className="text-sm text-red-300">{searchError}</p>}
          {results && results.length === 0 && (
            <p className="text-sm text-neutral-400">
              No business found. Try adding the city or street, or{" "}
              <button type="button" className="text-primary underline underline-offset-2" onClick={() => setMode("paste")}>
                paste your Place ID
              </button>
              .
            </p>
          )}
          {results && results.length > 0 && (
            <ul className="space-y-2" aria-label="Matching businesses">
              {results.map((p) => {
                const active = selected?.link === reviewLinkForPlaceId(p.placeId);
                return (
                  <li key={p.placeId}>
                    <button
                      type="button"
                      onClick={() => setSelected({ link: reviewLinkForPlaceId(p.placeId), name: p.name })}
                      aria-pressed={active}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
                        active ? "border-primary/60 bg-primary/10" : "border-white/10 bg-white/[0.02] hover:border-white/25"
                      }`}
                    >
                      <Icon name={active ? "check" : "pointer"} className={`mt-0.5 size-4 shrink-0 ${active ? "text-primary" : "text-neutral-500"}`} />
                      <span>
                        <span className="block font-medium text-white">{p.name}</span>
                        <span className="block text-sm text-neutral-400">{p.address}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="rl-paste" className="text-sm font-medium text-neutral-200">
            Your Place ID or Google review link
          </label>
          <input
            id="rl-paste"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="ChIJN1t_tDeuEmsRUsoyG83frY4 or https://g.page/r/…/review"
            className={`${input} font-mono text-sm`}
            spellCheck={false}
            autoComplete="off"
          />
          {parsed.kind === "error" ? (
            <p className="text-sm text-amber-300">{REVIEW_INPUT_ERRORS[parsed.reason]}</p>
          ) : (
            <p className="text-sm text-neutral-500">
              Don&apos;t know your Place ID? Look up your business in{" "}
              <a href={PLACE_ID_FINDER} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                Google&apos;s Place ID Finder
              </a>{" "}
              and copy the ID it shows.
            </p>
          )}
        </div>
      )}

      {picked && qr && (
        <div className="mt-6 border-t border-white/10 pt-6" aria-live="polite">
          <div className="grid gap-6 md:grid-cols-[1fr_220px]">
            <div className="min-w-0 space-y-5">
              <div>
                <div className="mb-2 text-sm font-medium text-neutral-200">Your Google review link{picked.name ? ` for ${picked.name}` : ""}</div>
                <div className="space-y-2">
                  <input readOnly value={picked.link} onFocus={(e) => e.currentTarget.select()} className={`${input} min-w-0 font-mono text-xs sm:text-[13px]`} aria-label="Google review link" />
                  <div className="flex gap-2">
                    <CopyButton text={picked.link} label="Copy link" />
                    <a href={picked.link} target="_blank" rel="noopener noreferrer" className={ghostButton}>
                      <Icon name="external" /> Test
                    </a>
                  </div>
                </div>
                <p className="mt-2 text-xs text-neutral-500">Open it once to check that Google shows your business with the review form.</p>
              </div>
              <div>
                <div className="mb-2 text-sm font-medium text-neutral-200">Ready-to-send text</div>
                <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm break-words text-neutral-300">{smsText}</p>
                <div className="mt-2">
                  <CopyButton text={smsText} label="Copy text" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3">
              <svg
                viewBox={`0 0 ${viewBox} ${viewBox}`}
                shapeRendering="crispEdges"
                className="w-[200px] rounded-xl bg-white"
                role="img"
                aria-label="QR code that opens your Google review page"
              >
                <path d={path} fill={color} />
              </svg>
              <div className="flex gap-1.5" role="radiogroup" aria-label="QR code color">
                {QR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={color === c.value}
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => setColor(c.value)}
                    className={`size-7 rounded-full border-2 transition ${color === c.value ? "border-white" : "border-transparent opacity-70 hover:opacity-100"}`}
                    style={{ background: c.value }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={downloadPng} className={ghostButton}>
                  <Icon name="download" /> PNG
                </button>
                <button type="button" onClick={downloadSvg} className={ghostButton}>
                  <Icon name="download" /> SVG
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-primary/30 bg-primary/[0.08] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-white">Stop sending this link by hand</div>
              <p className="mt-1 text-sm text-neutral-300">
                Review Requests texts or emails it to every customer 24 hours after the job, and shows you who clicked.
              </p>
            </div>
            <Link
              href={signedIn ? "/dashboard/settings" : "/signup"}
              onClick={rememberForSignup}
              className="lp-glow inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:bg-primary-hover"
            >
              {signedIn ? "Use it in my settings" : "Automate it, free for 14 days"} <Icon name="arrowRight" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

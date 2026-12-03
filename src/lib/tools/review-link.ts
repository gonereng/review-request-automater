/**
 * Turns what a business owner pastes (a Place ID, their "Ask for reviews" link, or a Google URL
 * that carries a place ID) into a direct Google review link. Runs in the browser, so no network.
 */

export type ParsedReviewInput =
  | { kind: "empty" }
  | { kind: "ok"; link: string; placeId?: string; source: "place_id" | "review_link" | "url_place_id" }
  | { kind: "error"; reason: "maps_link" | "share_link" | "not_google" | "unrecognized" };

export const PLACE_ID_FINDER = "https://developers.google.com/maps/documentation/places/web-service/place-id#find-id";
/** localStorage key: the free tool hands the generated link to onboarding. */
export const PREFILL_KEY = "rra_review_link";

// Place IDs are URL-safe base64-ish tokens: usually "ChIJ…" (27 chars), sometimes much longer.
const PLACE_ID = /^[A-Za-z0-9_-]{16,512}$/;
export const isPlaceId = (s: string) => PLACE_ID.test(s);
const PLACE_PARAMS = ["placeid", "place_id", "query_place_id"];

export function reviewLinkForPlaceId(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

const isGoogleHost = (host: string) => /(^|\.)google\.[a-z.]+$/.test(host);

export function parseReviewInput(raw: string): ParsedReviewInput {
  const input = raw.trim();
  if (!input) return { kind: "empty" };

  if (!/[\s/.:]/.test(input)) {
    return PLACE_ID.test(input) ? { kind: "ok", link: reviewLinkForPlaceId(input), placeId: input, source: "place_id" } : { kind: "error", reason: "unrecognized" };
  }

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return { kind: "error", reason: "unrecognized" };
  }
  if (/\s/.test(input)) return { kind: "error", reason: "unrecognized" };
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "g.page") {
    // Business Profile "Ask for reviews" link: g.page/r/<code>/review
    const m = url.pathname.match(/^\/r\/([A-Za-z0-9_-]+)/);
    if (m) return { kind: "ok", link: `https://g.page/r/${m[1]}/review`, source: "review_link" };
    return { kind: "error", reason: "share_link" };
  }

  if (isGoogleHost(host)) {
    for (const p of PLACE_PARAMS) {
      const id = url.searchParams.get(p);
      if (id && PLACE_ID.test(id)) return { kind: "ok", link: reviewLinkForPlaceId(id), placeId: id, source: "url_place_id" };
    }
    if (url.pathname.startsWith("/maps")) return { kind: "error", reason: "maps_link" };
    return { kind: "error", reason: "share_link" };
  }

  if (host === "maps.app.goo.gl" || (host === "goo.gl" && url.pathname.startsWith("/maps"))) return { kind: "error", reason: "maps_link" };
  if (host === "g.co" || host === "goo.gl") return { kind: "error", reason: "share_link" };
  return { kind: "error", reason: "not_google" };
}

export const REVIEW_INPUT_ERRORS: Record<Extract<ParsedReviewInput, { kind: "error" }>["reason"], string> = {
  maps_link:
    "That's a Google Maps link to your business, not a review link. It doesn't contain the Place ID we need. Look up your Place ID instead (see below), or copy the link from “Ask for reviews” in your Business Profile.",
  share_link: "That's a Google share link, which opens your profile but not the review form. Use the “Ask for reviews” link from your Business Profile, or your Place ID.",
  not_google: "This isn't a Google link. Paste your Place ID or the review link from your Google Business Profile.",
  unrecognized: "We couldn't read that. Paste a Place ID (it usually starts with “ChIJ”) or a link that starts with https://g.page/r/.",
};

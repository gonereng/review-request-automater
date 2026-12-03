/**
 * Reviews from the Google Places API (New), Place Details.
 *
 * Rules that shape this file (Google Maps Platform Terms and Places API policies):
 *  - Only the Place ID may be stored. Rating, count and reviews are fetched fresh for every
 *    widget view and never cached or saved.
 *  - Requesting `reviews` bills the "Place Details Enterprise + Atmosphere" SKU, so the field
 *    mask asks for nothing else from a more expensive tier and nothing we don't display.
 *  - Google returns at most 5 reviews, ordered by relevance. We show them unfiltered.
 */
import { isPlaceId } from "@/lib/tools/review-link";
import type { ReviewSource, WidgetReview } from "./types";

const FIELD_MASK = "rating,userRatingCount,googleMapsUri,reviews";

interface LocalizedText {
  text?: string;
  languageCode?: string;
}

interface PlacesReview {
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: LocalizedText;
  originalText?: LocalizedText;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  googleMapsUri?: string;
  flagContentUri?: string;
  visitDate?: { year?: number; month?: number };
}

interface PlacesResponse {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesReview[];
}

/** Only https links reach the embed script; anything else becomes null. */
export function safeUrl(u: unknown): string | null {
  if (typeof u !== "string" || u.length > 2048) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const clip = (s: unknown, max: number) => (typeof s === "string" ? s.slice(0, max) : "");

export function mapReview(r: PlacesReview): WidgetReview | null {
  const rating = Math.round(Number(r.rating));
  if (!(rating >= 1 && rating <= 5)) return null;
  const textLang = r.text?.languageCode;
  const originalLang = r.originalText?.languageCode;
  const year = Number(r.visitDate?.year);
  const month = Number(r.visitDate?.month);
  return {
    authorName: clip(r.authorAttribution?.displayName, 120) || "A Google user",
    authorUrl: safeUrl(r.authorAttribution?.uri),
    authorPhotoUrl: safeUrl(r.authorAttribution?.photoUri),
    rating,
    relativeTime: clip(r.relativePublishTimeDescription, 60),
    // Text can be empty: a star rating without words is a valid review.
    text: clip(r.text?.text ?? r.originalText?.text, 5000),
    translated: !!textLang && !!originalLang && textLang.split("-")[0] !== originalLang.split("-")[0],
    reviewUrl: safeUrl(r.googleMapsUri),
    flagUrl: safeUrl(r.flagContentUri),
    visitDate: year >= 2000 && month >= 1 && month <= 12 ? { year, month } : null,
  };
}

export const placesReviewsEnabled = () => !!process.env.GOOGLE_PLACES_API_KEY;

export function googlePlacesSource(fetchImpl: typeof fetch = fetch): ReviewSource {
  return {
    id: "google_places",
    async fetch({ placeId }, { language }) {
      const key = process.env.GOOGLE_PLACES_API_KEY;
      if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");
      if (!isPlaceId(placeId)) throw new Error("Invalid Place ID");
      const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=${encodeURIComponent(language)}`;
      const res = await fetchImpl(url, {
        headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELD_MASK },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Places API ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = (await res.json()) as PlacesResponse;
      const rating = Number(data.rating);
      const total = Number(data.userRatingCount);
      return {
        place: {
          rating: rating >= 1 && rating <= 5 ? Math.round(rating * 10) / 10 : null,
          totalReviews: Number.isInteger(total) && total >= 0 ? total : null,
          mapsUrl: safeUrl(data.googleMapsUri),
        },
        reviews: (data.reviews ?? []).slice(0, 5).map(mapReview).filter((r): r is WidgetReview => r !== null),
      };
    },
  };
}

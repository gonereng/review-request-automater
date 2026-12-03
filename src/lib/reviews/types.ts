/**
 * Review widget data, independent of where the reviews come from.
 *
 * Today the only source is the Google Places API, which returns the overall rating, the total
 * count and at most 5 reviews chosen by Google. Once the Google Business Profile API is approved,
 * a second ReviewSource can return all of a business's reviews in the same shape, so the embed
 * script and the dashboard don't change.
 */

export type ReviewSourceId = "google_places";

export interface WidgetReview {
  authorName: string;
  /** The author's Google Maps profile. */
  authorUrl: string | null;
  authorPhotoUrl: string | null;
  /** 1–5 */
  rating: number;
  /** "2 weeks ago", localized by Google. */
  relativeTime: string;
  text: string;
  /** True if Google translated the text; the original is on Google Maps (reviewUrl). */
  translated: boolean;
  /** The review on Google Maps. Google requires this link for every review. */
  reviewUrl: string | null;
  /** Google's "report this review" link. */
  flagUrl: string | null;
  /** Month and year of the visit. Google returns and requires this for places in France. */
  visitDate: { year: number; month: number } | null;
}

export interface WidgetFeed {
  /** "full": rating and reviews from Google. "link": only the review button (usage limit reached or plan inactive). */
  mode: "full" | "link";
  source: ReviewSourceId;
  /** Our own data, always present. */
  business: { name: string; writeReviewUrl: string };
  /** Google content; null in "link" mode. */
  place: { rating: number | null; totalReviews: number | null; mapsUrl: string | null } | null;
  reviews: WidgetReview[];
}

export interface ReviewSource {
  id: ReviewSourceId;
  /** Fetches fresh data. Google's terms don't allow storing it, so this runs per widget view. */
  fetch(ref: { placeId: string }, opts: { language: string }): Promise<Pick<WidgetFeed, "place" | "reviews">>;
}

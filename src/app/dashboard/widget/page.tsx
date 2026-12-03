import { getCurrentBusiness } from "@/lib/auth/current-business";
import { peekCount } from "@/lib/auth/rate-limit";
import { appUrl } from "@/lib/auth/session";
import { getEntitlement } from "@/lib/billing/entitlement";
import { placesReviewsEnabled } from "@/lib/reviews/google-places";
import { monthWindow, widgetMonthlyLimit } from "@/lib/reviews/widget";
import { placesSearchEnabled } from "@/lib/tools/places";
import { parseReviewInput } from "@/lib/tools/review-link";
import { WidgetSetup } from "./widget-setup";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review widget · Review Requests" };

export default async function WidgetPage() {
  const { business: b } = await getCurrentBusiness();
  const now = new Date();
  const ent = getEntitlement(b, { now, timezone: b.timezone, billingMode: process.env.BILLING_MODE });
  const limit = widgetMonthlyLimit(ent);
  const used = await peekCount(`widget:month:${b.id}`, monthWindow(now, b.timezone));
  const fromLink = parseReviewInput(b.googleReviewUrl);

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl">Review widget</h1>
        <p className="text-sm text-neutral-600">
          Show your Google rating and reviews on your own website. Paste one snippet, and it stays up to date by itself.
        </p>
      </div>
      <WidgetSetup
        placeId={b.googlePlaceId ?? null}
        suggestedPlaceId={fromLink.kind === "ok" ? (fromLink.placeId ?? null) : null}
        enabled={!!b.widgetEnabled}
        widgetKey={b.widgetKey ?? null}
        appUrl={appUrl()}
        searchEnabled={placesSearchEnabled()}
        reviewsEnabled={placesReviewsEnabled()}
        usage={{ used, limit: Number.isFinite(limit) ? limit : null, canShowReviews: limit > 0 }}
      />
    </div>
  );
}

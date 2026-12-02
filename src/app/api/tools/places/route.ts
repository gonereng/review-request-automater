import { NextResponse } from "next/server";
import { checkRateLimits } from "@/lib/auth/rate-limit";
import { clientIp } from "@/lib/auth/session";
import { placesSearchEnabled, searchPlaces } from "@/lib/tools/places";

const MIN = 60_000;

/** Business search for the public review link generator. Each call costs money, so it's rate limited per IP and globally. */
export async function POST(req: Request) {
  if (!placesSearchEnabled()) return NextResponse.json({ error: "Search isn't available. Paste your Place ID instead." }, { status: 404 });

  let query = "";
  try {
    const body = (await req.json()) as { query?: unknown };
    query = typeof body.query === "string" ? body.query.trim() : "";
  } catch {
    /* handled below */
  }
  if (query.length < 3 || query.length > 200) return NextResponse.json({ error: "Enter your business name and city." }, { status: 422 });

  const limit = await checkRateLimits([
    { key: `places:ip:${await clientIp()}`, limit: 10, windowMs: 10 * MIN },
    { key: `places:ip-day:${await clientIp()}`, limit: 40, windowMs: 24 * 60 * MIN },
    { key: "places:global", limit: Number(process.env.GOOGLE_PLACES_DAILY_LIMIT) || 500, windowMs: 24 * 60 * MIN },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many searches. Please wait a bit, or paste your Place ID instead." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  try {
    return NextResponse.json({ places: await searchPlaces(query) });
  } catch (err) {
    console.error("Place search failed:", err);
    return NextResponse.json({ error: "Search isn't working right now. Paste your Place ID instead." }, { status: 502 });
  }
}

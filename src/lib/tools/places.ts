/**
 * Business search for the free review link tool, via Google Places API (New) Text Search.
 * Optional: without GOOGLE_PLACES_API_KEY the tool only accepts Place IDs and review links.
 * Only id, name and address are requested (field mask), which keeps each call in the cheapest tier
 * that returns a name and address.
 */

export interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
}

export const placesSearchEnabled = () => !!process.env.GOOGLE_PLACES_API_KEY;

export async function searchPlaces(query: string, fetchImpl: typeof fetch = fetch): Promise<PlaceResult[]> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");
  const res = await fetchImpl("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress",
    },
    body: JSON.stringify({ textQuery: query, pageSize: 5, languageCode: "en" }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Places API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { places?: { id?: string; displayName?: { text?: string }; formattedAddress?: string }[] };
  return (data.places ?? [])
    .filter((p): p is { id: string; displayName?: { text?: string }; formattedAddress?: string } => typeof p.id === "string")
    .map((p) => ({ placeId: p.id, name: p.displayName?.text ?? "Unnamed place", address: p.formattedAddress ?? "" }));
}

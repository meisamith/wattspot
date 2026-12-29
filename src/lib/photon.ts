// Client-side autocomplete via Photon (photon.komoot.io). Nominatim's usage
// policy caps requests at 1/second and asks that you don't use it for
// live, keystroke-driven autocomplete — that's exactly this use case, so
// it's called directly from the browser against Photon's public instance
// instead (which is built for this), rather than through our own
// Nominatim proxy (see src/lib/nominatim-proxy.ts, still used for the
// one-shot address search/reverse-geocode flows elsewhere in the app).

export type PhotonSuggestion = {
  id: string;
  label: string;
  lat: number;
  lon: number;
};

// west,south,east,north — keeps results to India without needing a strict
// country filter param (Photon's public instance doesn't offer one).
const INDIA_BBOX = "68.0,6.5,97.5,37.5";

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    city?: string;
    district?: string;
    state?: string;
    countrycode?: string;
  };
};

export async function searchPhoton(
  query: string,
  center: { lat: number; lng: number } | null,
  signal?: AbortSignal,
): Promise<PhotonSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("limit", "8");
  url.searchParams.set("lang", "en");
  url.searchParams.set("bbox", INDIA_BBOX);
  if (center) {
    url.searchParams.set("lat", String(center.lat));
    url.searchParams.set("lon", String(center.lng));
  }

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Address search failed. Please try again.");
  const data = (await res.json()) as { features?: PhotonFeature[] };

  const seen = new Set<string>();
  const results: PhotonSuggestion[] = [];
  for (const feature of data.features ?? []) {
    const p = feature.properties;
    // A handful of Photon results carry no countrycode at all (large
    // admin areas); only drop results we can positively tell are elsewhere.
    if (p.countrycode && p.countrycode !== "IN") continue;
    const name = p.name?.trim();
    if (!name) continue;

    const area = [p.city, p.district, p.state].find((v) => v && v.trim() !== name);
    const label = area ? `${name}, ${area.trim()}` : name;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const [lon, lat] = feature.geometry.coordinates;
    results.push({ id: `${p.osm_type ?? "x"}-${p.osm_id ?? key}`, label, lat, lon });
    if (results.length >= 6) break;
  }
  return results;
}

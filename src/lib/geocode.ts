// Client-side helpers for address search and reverse geocoding. These call
// our own /api/geocode/* routes rather than the OpenStreetMap Nominatim API
// directly — the server enforces Nominatim's 1 request/second usage policy
// and caches repeat lookups across every visitor (see
// src/lib/nominatim-proxy.ts), which a per-browser-tab throttle can't do.

export type NominatimAddress = {
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  state_district?: string;
  state?: string;
};

export type NominatimResult = {
  display_name: string;
  lat: string;
  lon: string;
  address?: NominatimAddress;
};

export async function searchAddress(
  query: string,
  signal?: AbortSignal,
): Promise<NominatimResult[]> {
  if (query.trim().length < 3) return [];

  const url = new URL("/api/geocode/search", window.location.origin);
  url.searchParams.set("q", query);

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Address search failed. Please try again.");
  return (await res.json()) as NominatimResult[];
}

export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<NominatimResult | null> {
  const url = new URL("/api/geocode/reverse", window.location.origin);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));

  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  return (await res.json()) as NominatimResult;
}

export function localityFromResult(result: NominatimResult): string {
  const a = result.address;
  return a?.suburb || a?.neighbourhood || a?.city_district || a?.village || "";
}

export function cityFromResult(result: NominatimResult): string {
  const a = result.address;
  return a?.city || a?.town || a?.state_district || a?.state || "";
}

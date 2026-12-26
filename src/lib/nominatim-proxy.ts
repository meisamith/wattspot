import "server-only";
import { getSiteUrl } from "@/lib/site-url";

// Shared by both geocode route handlers. Nominatim's usage policy caps
// public API use at 1 request/second and asks for an identifying
// User-Agent — both of those are a property of *our server's* outbound
// calls, not any one visitor's, so they have to live here rather than in
// the client-side code that used to call Nominatim directly.

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const MIN_INTERVAL_MS = 1000;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_ENTRIES = 500;

let lastRequestAt = 0;
let queue: Promise<void> = Promise.resolve();

const cache = new Map<string, { data: unknown; expiresAt: number }>();

function cacheGet(key: string): unknown | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  // Refresh recency for a simple LRU-ish eviction order.
  cache.delete(key);
  cache.set(key, entry);
  return entry.data;
}

function cacheSet(key: string, data: unknown): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function throttledFetch(url: string): Promise<Response> {
  const run = async () => {
    const wait = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    return fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": `WattSpot/1.0 (${getSiteUrl()})`,
      },
    });
  };

  const result = queue.then(run, run);
  queue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/**
 * Fetches `${NOMINATIM_BASE}${path}` through the shared cache + 1 req/sec
 * throttle. Only our own route handlers build `path` (fixed strings plus
 * values already validated by zod/number parsing there), so there's no
 * user-controlled URL here.
 */
export async function fetchFromNominatim(path: string): Promise<unknown> {
  const cached = cacheGet(path);
  if (cached !== undefined) return cached;

  const res = await throttledFetch(`${NOMINATIM_BASE}${path}`);
  if (!res.ok) throw new Error("Address lookup failed. Please try again.");

  const data = (await res.json()) as unknown;
  cacheSet(path, data);
  return data;
}

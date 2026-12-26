import "server-only";

/**
 * Works with both a Fetch `Headers` (route handlers: `request.headers`) and
 * Next's `ReadonlyHeaders` from `headers()` (server actions) — both expose
 * `.get()`. Vercel sets `x-forwarded-for` on every request it proxies.
 */
export function getClientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}

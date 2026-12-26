import "server-only";
import { getSiteUrl } from "@/lib/site-url";

/**
 * CSRF guard for route handlers (Server Actions already get this check for
 * free from Next.js itself — this is only needed for src/app/api/*\/route.ts
 * handlers that mutate data on behalf of a logged-in session).
 *
 * Browsers attach `Origin` to every cross-site POST, and to same-site POSTs
 * too in all current browsers — so a mismatch means the request didn't come
 * from our own pages. A handful of old/unusual clients omit `Origin`
 * entirely even for a legitimate same-origin call; failing open in that one
 * case (rather than breaking them) is an acceptable trade for an app this
 * size, since the two real state-changing surfaces this guards — starting a
 * payment order and confirming one's own payment signature — require a
 * valid session and a cryptographic signature respectively, so Origin is a
 * second layer here, not the only one.
 */
export function isTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).host === new URL(getSiteUrl()).host;
  } catch {
    return false;
  }
}

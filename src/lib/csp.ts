// Built per-request in middleware (not next.config.ts's static headers())
// because script-src needs a fresh nonce every request — Next.js's App
// Router automatically attaches this same nonce to every script tag *it*
// renders (the webpack runtime, the inline RSC flight-data scripts), so
// those can run without 'unsafe-inline', while no other origin can inject
// an inline <script> and have it execute.
const SUPABASE_HOST = "https://*.supabase.co";
const RAZORPAY_HOSTS = "https://*.razorpay.com"; // checkout.js, its iframe, and its API/analytics subdomains
const OSM_TILE_HOSTS = "https://*.tile.openstreetmap.org";
const PHOTON_HOST = "https://photon.komoot.io"; // address-search autocomplete, called directly from the browser

export function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' ${RAZORPAY_HOSTS}`,
    // Dynamic inline `style` attributes from Radix UI / Framer Motion (element
    // positioning, animation transforms) have no practical nonce-based
    // alternative — they're set via the style property at runtime, not as
    // static <style> tags — so this one directive keeps 'unsafe-inline'.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${SUPABASE_HOST} ${OSM_TILE_HOSTS} https://images.unsplash.com`,
    "font-src 'self' data:",
    // Tile hosts are needed here too, not just in img-src: this CSP is also
    // served on public/sw.js's own response, and that's what governs the
    // service worker's execution realm — its `fetch(event.request)` calls
    // are connect-src requests, even for what started as an <img> tile load.
    `connect-src 'self' ${SUPABASE_HOST} ${RAZORPAY_HOSTS} ${OSM_TILE_HOSTS} ${PHOTON_HOST}`,
    `frame-src ${RAZORPAY_HOSTS}`,
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

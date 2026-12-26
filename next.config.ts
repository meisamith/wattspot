import type { NextConfig } from "next";

// Every host below is one the app actually talks to — nothing is allowed
// "just in case." Nominatim (OpenStreetMap geocoding) isn't here: since the
// security hardening pass, the browser never calls it directly — our own
// /api/geocode/* routes proxy that server-side (see src/lib/nominatim-proxy.ts).
const SUPABASE_HOST = "https://*.supabase.co";
const RAZORPAY_HOSTS = "https://*.razorpay.com"; // checkout.js, its iframe, and its API/analytics subdomains
const OSM_TILE_HOSTS = "https://*.tile.openstreetmap.org";

const csp = [
  "default-src 'self'",
  `script-src 'self' ${RAZORPAY_HOSTS}`,
  // Dynamic inline `style` attributes from Radix UI / Framer Motion (element
  // positioning, animation transforms) have no practical CSP alternative
  // short of per-request nonces — not worth the complexity for this app.
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${SUPABASE_HOST} ${OSM_TILE_HOSTS} https://images.unsplash.com`,
  "font-src 'self' data:",
  `connect-src 'self' ${SUPABASE_HOST} ${RAZORPAY_HOSTS}`,
  `frame-src ${RAZORPAY_HOSTS}`,
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "geolocation=(self), camera=(), microphone=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

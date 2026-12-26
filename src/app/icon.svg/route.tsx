// A plain route (rather than the static icon.svg file convention) so this
// coexists with the other dynamic icon routes in this directory
// (icon-192.png, icon-512.png, apple-icon) — mixing the static file
// convention with dynamic icon routes made `next build`'s page-data
// collection crash with "no direct app page entry found for /icon.svg".
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
  <rect width="24" height="24" rx="6" fill="#047857"/>
  <path
    d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"
    fill="#A3E635"
    transform="translate(6 6) scale(0.5)"
  />
</svg>
`;

export async function GET() {
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}

import L from "leaflet";
import { ZAP_PATH } from "@/lib/bolt-mark";
import type { SpotType } from "@/types/database";

// Darker than the brand tokens so white marker text clears 4.5:1 contrast.
const MARKER_COLORS: Record<SpotType, string> = {
  parking: "#1D4ED8",
  charger: "#15803D",
  both: "#6D28D9",
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Icon markup is static (not re-created per selection) so the browser can
// actually transition the pill's transform/border when ExploreMap mutates
// them in place on selection/hover — swapping the whole icon via setIcon
// would replace the DOM node and skip the transition entirely.
// The one signature mark — a rounded price tag with a tiny bolt — shared by
// map pins, cards and list rows (see components/shared/price-pin.tsx for the
// React version used outside Leaflet).
export function createPriceMarkerIcon(price: number, category: SpotType, availableNow = false): L.DivIcon {
  const color = MARKER_COLORS[category];
  const transition = prefersReducedMotion() ? "" : "transition:transform 220ms cubic-bezier(.34,1.56,.64,1),border-color 150ms ease-out;";
  const dot = availableNow
    ? `<span class="wattspot-available-dot" style="margin-right:4px;"></span>`
    : "";
  const html = `
    <div style="
      display:inline-flex;align-items:center;justify-content:center;gap:3px;
      background:${color};color:#ffffff;font-weight:600;font-size:12px;
      line-height:1;padding:5px 9px;border-radius:9999px;white-space:nowrap;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      border:2px solid transparent;
      transform:scale(1);
      transform-origin:center bottom;
      ${transition}
    ">${dot}<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="${ZAP_PATH}"/></svg>₹${Math.round(price)}/hr</div>
  `;

  return L.divIcon({
    html,
    className: "wattspot-price-marker",
    iconSize: [70, 28],
    iconAnchor: [35, 28],
  });
}

export function createClusterIcon(count: number): L.DivIcon {
  const html = `
    <div style="
      display:flex;align-items:center;justify-content:center;
      width:40px;height:40px;border-radius:9999px;
      background:#16A34A;color:#0F172A;font-weight:700;font-size:13px;
      border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);
    ">${count}</div>
  `;
  return L.divIcon({ html, className: "wattspot-cluster-marker", iconSize: [40, 40] });
}

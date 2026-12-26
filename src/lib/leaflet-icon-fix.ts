import L from "leaflet";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

type StaticImg = string | { src: string };
function srcOf(img: StaticImg): string {
  return typeof img === "string" ? img : img.src;
}

let fixed = false;

// Webpack breaks Leaflet's default marker icon URLs; point them at the
// bundled assets ourselves instead. Safe to call more than once.
export function fixLeafletIcons() {
  if (fixed) return;
  fixed = true;
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: srcOf(iconRetinaUrl as StaticImg),
    iconUrl: srcOf(iconUrl as StaticImg),
    shadowUrl: srcOf(shadowUrl as StaticImg),
  });
}

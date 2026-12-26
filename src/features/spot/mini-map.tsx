"use client";

import { MapContainer, TileLayer, Circle, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { fixLeafletIcons } from "@/lib/leaflet-icon-fix";

const APPROX_RADIUS_METERS = 350;

fixLeafletIcons();

export default function SpotMiniMap({
  lat,
  lng,
  exact = false,
}: {
  lat: number;
  lng: number;
  /** Show the precise pin instead of an approximate privacy circle — only
   * once the exact address has been revealed (after booking confirmation). */
  exact?: boolean;
}) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={15}
      scrollWheelZoom={false}
      dragging={false}
      doubleClickZoom={false}
      touchZoom={false}
      zoomControl={false}
      attributionControl={false}
      className="isolate h-56 w-full rounded-xl sm:h-72"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {exact ? (
        <Marker position={[lat, lng]} />
      ) : (
        <Circle
          center={[lat, lng]}
          radius={APPROX_RADIUS_METERS}
          pathOptions={{ color: "#16A34A", fillColor: "#16A34A", fillOpacity: 0.2, weight: 2 }}
        />
      )}
    </MapContainer>
  );
}

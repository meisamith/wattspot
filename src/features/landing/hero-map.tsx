"use client";

import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { fixLeafletIcons } from "@/lib/leaflet-icon-fix";
import { createPriceMarkerIcon } from "@/features/explore/marker-icon";
import type { SpotType } from "@/types/database";

fixLeafletIcons();

export type HeroMapSpot = {
  id: string;
  lat: number;
  lng: number;
  price_per_hour: number;
  spot_type: SpotType;
};

export default function HeroMap({
  spots,
  center,
}: {
  spots: HeroMapSpot[];
  center: [number, number];
}) {
  return (
    <MapContainer
      center={center}
      zoom={12}
      scrollWheelZoom={false}
      zoomControl={false}
      attributionControl={false}
      className="isolate h-40 w-full rounded-xl sm:h-48"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {spots.map((spot) => (
        <Marker
          key={spot.id}
          position={[spot.lat, spot.lng]}
          icon={createPriceMarkerIcon(spot.price_per_hour, spot.spot_type)}
          eventHandlers={{
            click: () => {
              window.location.href = `/spots/${spot.id}`;
            },
          }}
        />
      ))}
    </MapContainer>
  );
}

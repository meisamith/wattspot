"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import type L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fixLeafletIcons } from "@/lib/leaflet-icon-fix";
import type { LatLngBounds } from "@/lib/geo";
import { createPriceMarkerIcon, createClusterIcon } from "./marker-icon";
import { isAvailableNow, type ExploreSpot } from "./queries";

fixLeafletIcons();

function boundsFromMap(map: L.Map): LatLngBounds {
  const b = map.getBounds();
  return { north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() };
}

function boundsChangedSignificantly(a: LatLngBounds, b: LatLngBounds): boolean {
  const latSpan = Math.max(a.north - a.south, 0.001);
  const lngSpan = Math.max(a.east - a.west, 0.001);
  const threshold = 0.25;
  return (
    Math.abs(a.north - b.north) > latSpan * threshold ||
    Math.abs(a.south - b.south) > latSpan * threshold ||
    Math.abs(a.east - b.east) > lngSpan * threshold ||
    Math.abs(a.west - b.west) > lngSpan * threshold
  );
}

function MapEventsBridge({ onSettled }: { onSettled: (bounds: LatLngBounds) => void }) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const map = useMapEvents({
    moveend() {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onSettled(boundsFromMap(map)), 400);
    },
  });
  return null;
}

function InitialBoundsReporter({ onReady }: { onReady: (bounds: LatLngBounds) => void }) {
  const map = useMap();
  const reported = useRef(false);
  if (!reported.current) {
    reported.current = true;
    // Defer to avoid updating parent state during this child's render.
    setTimeout(() => onReady(boundsFromMap(map)), 0);
  }
  return null;
}

function FlyTo({ lat, lng, zoom, token }: { lat: number; lng: number; zoom: number; token: number }) {
  const map = useMap();
  const lastToken = useRef(token);
  if (lastToken.current !== token) {
    lastToken.current = token;
    setTimeout(() => map.flyTo([lat, lng], zoom), 0);
  }
  return null;
}

export default function ExploreMap({
  spots,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  center,
  zoom,
  flyToken,
  lastQueriedBounds,
  onSearchThisArea,
  onInitialBounds,
  userLocation,
}: {
  spots: ExploreSpot[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  center: [number, number];
  zoom: number;
  flyToken: number;
  lastQueriedBounds: LatLngBounds | null;
  onSearchThisArea: (bounds: LatLngBounds) => void;
  onInitialBounds: (bounds: LatLngBounds) => void;
  userLocation: { lat: number; lng: number } | null;
}) {
  const [liveBounds, setLiveBounds] = useState<LatLngBounds | null>(null);
  const markerRefs = useRef(new Map<string, L.Marker>());

  useEffect(() => {
    markerRefs.current.forEach((marker, id) => {
      const pill = marker.getElement()?.firstElementChild as HTMLElement | null;
      if (!pill) return;
      const isActive = id === selectedId || id === hoveredId;
      pill.style.transform = `scale(${isActive ? 1.12 : 1})`;
      pill.style.borderColor = isActive ? "#ffffff" : "transparent";
    });
  }, [selectedId, hoveredId]);

  const showSearchButton =
    liveBounds !== null &&
    lastQueriedBounds !== null &&
    boundsChangedSignificantly(liveBounds, lastQueriedBounds);

  return (
    <div className="relative size-full select-none">
      <MapContainer
        center={center}
        zoom={zoom}
        className="isolate size-full"
        zoomControl={false}
        dragging
        scrollWheelZoom
        doubleClickZoom
        touchZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="bottomright" />
        <InitialBoundsReporter onReady={onInitialBounds} />
        <MapEventsBridge onSettled={setLiveBounds} />
        <FlyTo lat={center[0]} lng={center[1]} zoom={zoom} token={flyToken} />

        {userLocation ? (
          <Circle
            center={[userLocation.lat, userLocation.lng]}
            radius={60}
            pathOptions={{ color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.35, weight: 2 }}
          />
        ) : null}

        <MarkerClusterGroup
          chunkedLoading
          iconCreateFunction={(cluster: L.MarkerCluster) =>
            createClusterIcon(cluster.getChildCount())
          }
        >
          {spots.map((spot) => (
            <Marker
              key={spot.id}
              ref={(instance) => {
                if (instance) markerRefs.current.set(spot.id, instance);
                else markerRefs.current.delete(spot.id);
              }}
              position={[spot.lat, spot.lng]}
              icon={createPriceMarkerIcon(spot.price_per_hour, spot.spot_type, isAvailableNow(spot))}
              eventHandlers={{
                click: () => onSelect(spot.id),
                mouseover: () => onHover(spot.id),
                mouseout: () => onHover(null),
              }}
            />
          ))}
        </MarkerClusterGroup>
      </MapContainer>

      {showSearchButton ? (
        <Button
          size="sm"
          className="absolute top-4 left-1/2 z-[1000] -translate-x-1/2 shadow-lg"
          onClick={() => liveBounds && onSearchThisArea(liveBounds)}
        >
          <RefreshCw className="size-3.5" />
          Search this area
        </Button>
      ) : null}
    </div>
  );
}

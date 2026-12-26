import { distanceKm } from "@/lib/geo";
import { vehicleFitsSpot, type VehicleProfile } from "@/lib/vehicles";
import { isAvailableNow, type ExploreSpot } from "./queries";

/** The closest available-now spot that fits the driver's vehicle (or any, if we don't know it). */
export function pickBestForYou(
  spots: ExploreSpot[],
  userLocation: { lat: number; lng: number } | null,
  viewerVehicle: VehicleProfile | null,
): ExploreSpot | null {
  const availableNow = spots.filter(isAvailableNow);
  const candidates = viewerVehicle ? availableNow.filter((s) => vehicleFitsSpot(viewerVehicle, s)) : availableNow;
  if (candidates.length === 0) return null;
  if (!userLocation) return candidates[0];

  return candidates.reduce((best, s) =>
    distanceKm(userLocation.lat, userLocation.lng, s.lat, s.lng) <
    distanceKm(userLocation.lat, userLocation.lng, best.lat, best.lng)
      ? s
      : best,
  );
}

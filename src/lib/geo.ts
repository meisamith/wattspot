const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

const WALK_SPEED_KMH = 4.5;
const WALKABLE_KM = 1.2;

/** Minutes to walk a distance — only meaningful for short, walkable hops. */
export function walkingMinutes(km: number): number {
  return Math.max(1, Math.round((km / WALK_SPEED_KMH) * 60));
}

export function isWalkable(km: number): boolean {
  return km <= WALKABLE_KM;
}

const DRIVE_SPEED_KMH = 24; // conservative urban average — a rough feel, not a route estimate

/** Rough "how long to get there by vehicle" — always approximate, never a routed ETA. */
export function estimateDriveMinutes(km: number): number {
  return Math.max(1, Math.round((km / DRIVE_SPEED_KMH) * 60));
}

export type LatLngBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

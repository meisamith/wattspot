import { createClient } from "@/lib/supabase/client";
import { formatTime12h } from "@/lib/time-format";
import { getISTParts } from "@/lib/datetime";
import type { LatLngBounds } from "@/lib/geo";
import type { AvailabilityRow, SpotRow } from "@/types/database";
import type { ExploreFilters } from "./types";

export type ExploreSpot = SpotRow & {
  availability: Pick<AvailabilityRow, "day_of_week" | "start_time" | "end_time">[];
};

// Availability windows are stored as IST wall-clock times (a host picking
// "9 AM - 6 PM" means 9-6 in India, not in whatever timezone a visitor's
// device happens to be set to) — so "is this open right now" must compute
// "now" in IST too, via getISTParts, never the device's local getDay()/
// getHours(). A browser (or server) set to any other timezone would
// otherwise compare IST availability windows against the wrong wall-clock
// hour, hiding spots that are genuinely open right now.
export function isAvailableNow(spot: ExploreSpot): boolean {
  const parts = getISTParts(new Date());
  const hhmm = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;

  return spot.availability.some(
    (a) => a.day_of_week === parts.dayOfWeek && a.start_time.slice(0, 5) <= hhmm && hhmm < a.end_time.slice(0, 5),
  );
}

/** "Free till 6:30 pm" — the end of the availability window covering right now, if any. */
export function availableUntilLabel(spot: ExploreSpot, now: Date = new Date()): string | null {
  const parts = getISTParts(now);
  const hhmm = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
  const window = spot.availability.find(
    (a) => a.day_of_week === parts.dayOfWeek && a.start_time.slice(0, 5) <= hhmm && hhmm < a.end_time.slice(0, 5),
  );
  if (!window) return null;
  const end = window.end_time.slice(0, 5);
  return end >= "23:59" ? "Open all day" : `Free till ${formatTime12h(end)}`;
}

export async function fetchSpotsInBounds(
  bounds: LatLngBounds,
  filters: ExploreFilters,
): Promise<ExploreSpot[]> {
  const supabase = createClient();

  let query = supabase
    .from("spots")
    .select("*, availability(day_of_week, start_time, end_time)")
    .eq("is_active", true)
    .gte("lat", bounds.south)
    .lte("lat", bounds.north)
    .gte("lng", bounds.west)
    .lte("lng", bounds.east)
    .lte("price_per_hour", filters.maxPrice)
    .limit(200);

  if (filters.types.length > 0) query = query.in("spot_type", filters.types);
  if (filters.connectors.length > 0) query = query.overlaps("connector_types", filters.connectors);
  if (filters.vehicles.length > 0) query = query.overlaps("vehicle_types", filters.vehicles);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let spots = (data ?? []) as ExploreSpot[];
  if (filters.availableNow) {
    spots = spots.filter(isAvailableNow);
  }
  return spots;
}

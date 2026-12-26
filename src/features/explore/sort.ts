import { distanceKm } from "@/lib/geo";
import type { ExploreSpot } from "./queries";
import type { SortOption } from "./types";

export function sortSpots(
  spots: ExploreSpot[],
  sort: SortOption,
  userLocation: { lat: number; lng: number } | null,
): ExploreSpot[] {
  const copy = [...spots];

  if (sort === "cheapest") {
    return copy.sort((a, b) => a.price_per_hour - b.price_per_hour);
  }

  if (sort === "top_rated") {
    return copy.sort((a, b) => {
      if (b.avg_rating !== a.avg_rating) return b.avg_rating - a.avg_rating;
      return b.review_count - a.review_count;
    });
  }

  if (sort === "nearest" && userLocation) {
    return copy.sort(
      (a, b) =>
        distanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng) -
        distanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng),
    );
  }

  return copy;
}

"use client";

import { useEffect, useMemo, useRef } from "react";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ExploreSpotCardSkeleton } from "@/components/shared/skeletons";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { distanceKm, estimateDriveMinutes } from "@/lib/geo";
import { ExploreSpotCard } from "./spot-card";
import { BestForYouCard } from "./best-for-you-card";
import { pickBestForYou } from "./best-for-you";
import { describeActiveFilters } from "./active-filter-chips";
import { sortSpots } from "./sort";
import type { ExploreSpot } from "./queries";
import type { ExploreFilters } from "./types";
import type { VehicleProfile } from "@/lib/vehicles";

export type NearestAlternative = {
  locality: string;
  count: number;
  distanceKm: number;
  lat: number;
  lng: number;
};

export function ExploreSpotList({
  spots,
  loading,
  error,
  onRetry,
  onClearFilters,
  onZoomOut,
  filters,
  selectedId,
  onSelect,
  onHover,
  userLocation,
  sort,
  viewerVehicle = null,
  nearestAlternative = null,
  onViewAlternative,
}: {
  spots: ExploreSpot[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClearFilters: () => void;
  onZoomOut: () => void;
  filters: ExploreFilters;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  userLocation: { lat: number; lng: number } | null;
  sort: ExploreFilters["sort"];
  viewerVehicle?: VehicleProfile | null;
  nearestAlternative?: NearestAlternative | null;
  onViewAlternative?: () => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  const sorted = useMemo(
    () => sortSpots(spots, sort, userLocation),
    [spots, sort, userLocation],
  );

  const bestForYou = useMemo(
    () => pickBestForYou(sorted, userLocation, viewerVehicle),
    [sorted, userLocation, viewerVehicle],
  );
  const rest = bestForYou ? sorted.filter((s) => s.id !== bestForYou.id) : sorted;

  useEffect(() => {
    if (!selectedId) return;
    const el = listRef.current?.querySelector(`[data-spot-id="${selectedId}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedId]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <ExploreSpotCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={onRetry} />;
  }

  if (sorted.length === 0) {
    const activeLabels = describeActiveFilters(filters);
    const hasActiveFilters = activeLabels.length > 0;

    return (
      <EmptyState
        icon={SearchX}
        title="No spots match here"
        description={
          nearestAlternative
            ? `Nothing right here. ${nearestAlternative.count} spot${nearestAlternative.count === 1 ? "" : "s"} in ${nearestAlternative.locality}, about ${estimateDriveMinutes(nearestAlternative.distanceKm)} min away.`
            : hasActiveFilters
              ? `No spots match: ${activeLabels.join(", ")}. Try a bigger area, or clear these filters.`
              : "Try a bigger area — there may be spots just outside this view."
        }
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            {nearestAlternative ? (
              <Button variant="outline" onClick={onViewAlternative}>
                View {nearestAlternative.locality}
              </Button>
            ) : (
              <Button variant="outline" onClick={onZoomOut}>
                Search a bigger area
              </Button>
            )}
            {hasActiveFilters ? (
              <Button variant="outline" onClick={onClearFilters}>
                Clear all
              </Button>
            ) : null}
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {bestForYou ? (
        <BestForYouCard spot={bestForYou} userLocation={userLocation} viewerVehicle={viewerVehicle} />
      ) : null}

      <FadeInStagger ref={listRef} className="space-y-3">
        {rest.map((spot) => (
          <FadeInItem key={spot.id}>
            <ExploreSpotCard
              spot={spot}
              distanceKm={
                userLocation ? distanceKm(userLocation.lat, userLocation.lng, spot.lat, spot.lng) : null
              }
              selected={spot.id === selectedId}
              onSelect={() => onSelect(spot.id)}
              onHoverChange={(hovering) => onHover(hovering ? spot.id : null)}
              viewerVehicle={viewerVehicle}
            />
          </FadeInItem>
        ))}
      </FadeInStagger>
    </div>
  );
}

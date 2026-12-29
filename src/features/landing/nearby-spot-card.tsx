"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { SpotImage } from "@/components/shared/spot-image";
import { PricePin } from "@/components/shared/price-pin";
import { AvailableDot } from "@/components/shared/available-dot";
import { cn } from "@/lib/utils";
import { formatDistance, isWalkable, walkingMinutes } from "@/lib/geo";
import { isAvailableNow, type ExploreSpot } from "@/features/explore/queries";

/** A photo-forward, vertically-stacked card for the home page's map-first
 * nearby-spots rail — distinct from ExploreSpotCard's horizontal layout,
 * which suits a narrower list column better. */
export function NearbySpotCard({
  spot,
  distanceKm,
  selected,
  onSelect,
  onHoverChange,
  className,
}: {
  spot: ExploreSpot;
  distanceKm: number | null;
  selected: boolean;
  onSelect: () => void;
  onHoverChange: (hovering: boolean) => void;
  className?: string;
}) {
  const available = isAvailableNow(spot);

  return (
    <Link
      href={`/spots/${spot.id}`}
      onClick={onSelect}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      onFocus={() => onHoverChange(true)}
      onBlur={() => onHoverChange(false)}
      data-spot-id={spot.id}
      className={cn(
        "block shrink-0 snap-start touch-manipulation select-none overflow-hidden rounded-2xl bg-card shadow-md shadow-black/5 transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected && "shadow-lg ring-2 ring-primary",
        className,
      )}
    >
      <div className="relative h-32 w-full">
        <SpotImage src={spot.photos[0]} alt="" category={spot.spot_type} sizes="260px" />
        <PricePin amount={spot.price_per_hour} className="absolute top-2.5 right-2.5 shadow-md" />
        {available ? (
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
            <AvailableDot />
            Available now
          </span>
        ) : null}
      </div>
      <div className="p-3.5">
        <h3 className="truncate text-sm font-semibold text-foreground">{spot.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          {spot.review_count > 0 ? (
            <span className="flex items-center gap-1">
              <Star className="size-3 fill-current text-warning" aria-hidden="true" />
              {spot.avg_rating.toFixed(1)} ({spot.review_count})
            </span>
          ) : (
            <span>New</span>
          )}
          {distanceKm !== null ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{isWalkable(distanceKm) ? `${walkingMinutes(distanceKm)} min walk` : formatDistance(distanceKm)}</span>
            </>
          ) : null}
        </p>
      </div>
    </Link>
  );
}

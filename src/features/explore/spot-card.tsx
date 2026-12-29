"use client";

import Link from "next/link";
import { Star, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SpotImage } from "@/components/shared/spot-image";
import { PricePin } from "@/components/shared/price-pin";
import { AvailableDot } from "@/components/shared/available-dot";
import { cn } from "@/lib/utils";
import { formatDistance, isWalkable, walkingMinutes } from "@/lib/geo";
import { vehicleFitsSpot, type VehicleProfile } from "@/lib/vehicles";
import type { SpotType } from "@/types/database";
import { availableUntilLabel, isAvailableNow, type ExploreSpot } from "./queries";

const TYPE_LABEL: Record<SpotType, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export function ExploreSpotCard({
  spot,
  distanceKm,
  selected,
  onSelect,
  onHoverChange,
  viewerVehicle = null,
}: {
  spot: ExploreSpot;
  distanceKm: number | null;
  selected: boolean;
  onSelect: () => void;
  onHoverChange: (hovering: boolean) => void;
  viewerVehicle?: VehicleProfile | null;
}) {
  const available = isAvailableNow(spot);
  const fits = viewerVehicle ? vehicleFitsSpot(viewerVehicle, spot) : null;
  const freeTill = available ? availableUntilLabel(spot) : null;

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
        "flex touch-manipulation select-none gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-primary ring-1 ring-primary" : "border-border",
      )}
    >
      <div className="relative size-24 shrink-0 overflow-hidden rounded-lg sm:size-28">
        <SpotImage src={spot.photos[0]} alt="" category={spot.spot_type} sizes="112px" />
        {available ? (
          <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-background/95 px-1.5 py-0.5 text-[10px] font-medium text-primary shadow-sm">
            <AvailableDot />
            Available now
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 min-h-10 text-sm font-medium text-foreground">{spot.title}</h3>
          <Badge variant="outline" className="shrink-0">
            {TYPE_LABEL[spot.spot_type]}
          </Badge>
        </div>

        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
          {[spot.locality, spot.city].filter(Boolean).join(", ")}
        </p>

        {fits !== null ? (
          <p
            className={cn(
              "mt-0.5 flex items-center gap-1 text-xs font-medium",
              fits ? "text-primary" : "text-destructive",
            )}
          >
            {fits ? (
              <Check className="size-3 shrink-0" aria-hidden="true" />
            ) : (
              <X className="size-3 shrink-0" aria-hidden="true" />
            )}
            {fits ? `Fits your ${viewerVehicle!.shortLabel}` : `Doesn't fit your ${viewerVehicle!.shortLabel}`}
          </p>
        ) : null}

        {freeTill ? <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{freeTill}</p> : null}

        <div className="mt-auto flex items-center justify-between pt-2">
          <PricePin amount={spot.price_per_hour} />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {spot.review_count > 0 ? (
              <span className="flex items-center gap-0.5">
                <Star className="size-3 fill-current text-warning" aria-hidden="true" />
                {spot.avg_rating.toFixed(1)} ({spot.review_count})
              </span>
            ) : (
              <span>New</span>
            )}
            {distanceKm !== null ? (
              <span>· {isWalkable(distanceKm) ? `${walkingMinutes(distanceKm)} min walk` : formatDistance(distanceKm)}</span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}

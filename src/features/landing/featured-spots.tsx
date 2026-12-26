import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SpotImage } from "@/components/shared/spot-image";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { PricePin } from "@/components/shared/price-pin";
import type { SpotRow, SpotType } from "@/types/database";

const TYPE_LABEL: Record<SpotType, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export function FeaturedSpots({ spots }: { spots: SpotRow[] }) {
  if (spots.length === 0) return null;

  return (
    <FadeInStagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {spots.map((spot) => (
        <FadeInItem key={spot.id}>
          <Link
            href={`/spots/${spot.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative aspect-4/3 w-full">
              <SpotImage src={spot.photos[0]} alt="" category={spot.spot_type} sizes="(min-width: 1024px) 25vw, 50vw" />
              <Badge className="absolute top-3 left-3 bg-background text-foreground shadow-sm">
                {TYPE_LABEL[spot.spot_type]}
              </Badge>
            </div>
            <div className="flex flex-1 flex-col gap-1 p-4">
              <h3 className="line-clamp-2 min-h-10 font-medium text-foreground">{spot.title}</h3>
              <p className="line-clamp-1 text-sm text-muted-foreground">
                {[spot.locality, spot.city].filter(Boolean).join(", ")}
              </p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <PricePin amount={spot.price_per_hour} />
                {spot.review_count > 0 ? (
                  <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                    <Star className="size-3 fill-current text-warning" aria-hidden="true" />
                    {spot.avg_rating.toFixed(1)} ({spot.review_count})
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">New</span>
                )}
              </div>
            </div>
          </Link>
        </FadeInItem>
      ))}
    </FadeInStagger>
  );
}

import { Badge } from "@/components/ui/badge";
import { AMENITY_OPTIONS } from "@/lib/spot-options";

export function SpotAmenitiesList({ amenities }: { amenities: string[] }) {
  if (amenities.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">Amenities</h2>
      <div className="flex flex-wrap gap-2">
        {amenities.map((value) => (
          <Badge key={value} variant="secondary">
            {AMENITY_OPTIONS.find((a) => a.value === value)?.label ?? value}
          </Badge>
        ))}
      </div>
    </div>
  );
}

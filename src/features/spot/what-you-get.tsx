import { Umbrella, Camera, Clock3, Zap } from "lucide-react";
import { CONNECTOR_OPTIONS } from "@/lib/spot-options";
import type { SpotRow } from "@/types/database";

export function SpotWhatYouGet({ spot }: { spot: SpotRow }) {
  const items: { icon: typeof Umbrella; label: string }[] = [];

  if (spot.covered === true) items.push({ icon: Umbrella, label: "Covered" });
  if (spot.amenities.includes("CCTV")) items.push({ icon: Camera, label: "CCTV" });
  if (spot.amenities.includes("24/7 access")) items.push({ icon: Clock3, label: "Open 24x7" });
  if (spot.connector_types.length > 0) {
    const label = spot.connector_types
      .map((c) => CONNECTOR_OPTIONS.find((o) => o.value === c)?.label ?? c)
      .join(", ");
    items.push({ icon: Zap, label });
  }

  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">What you get</h2>
      <div className="flex flex-wrap gap-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <item.icon className="size-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-foreground">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

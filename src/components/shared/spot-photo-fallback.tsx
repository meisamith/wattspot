import { MapPin, BatteryCharging, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpotType } from "@/types/database";

const ICONS: Record<SpotType, typeof MapPin> = {
  parking: MapPin,
  charger: BatteryCharging,
  both: Layers,
};

const GRADIENTS: Record<SpotType, string> = {
  parking: "from-sky-600/40 to-sky-950/60",
  charger: "from-emerald-600/40 to-emerald-950/60",
  both: "from-violet-600/40 to-violet-950/60",
};

export function SpotPhotoFallback({
  category,
  className,
}: {
  category: SpotType;
  className?: string;
}) {
  const Icon = ICONS[category];

  return (
    <div
      className={cn(
        "flex items-center justify-center bg-gradient-to-br bg-muted",
        GRADIENTS[category],
        className,
      )}
    >
      <Icon className="size-10 text-white/80" aria-hidden="true" />
    </div>
  );
}

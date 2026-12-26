import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { vehicleFitsSpot, estimateChargeAddedKm, type VehicleProfile } from "@/lib/vehicles";
import type { SpotRow } from "@/types/database";

/** Only rendered once the caller has confirmed this is a known EV (not "Other"). */
export function VehicleFitBanner({ vehicle, spot }: { vehicle: VehicleProfile; spot: SpotRow }) {
  const fits = vehicleFitsSpot(vehicle, spot);
  const addedKm = fits ? estimateChargeAddedKm(vehicle, spot, 1) : null;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
        fits ? "border-primary/30 bg-primary/5 text-primary" : "border-destructive/30 bg-destructive/5 text-destructive",
      )}
    >
      {fits ? (
        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="size-4 shrink-0" aria-hidden="true" />
      )}
      <span>
        {fits ? `Fits your ${vehicle.shortLabel}` : `Doesn't fit your ${vehicle.shortLabel}`}
        {addedKm ? ` · 1 hour here adds about ${addedKm} km (approx)` : ""}
      </span>
    </div>
  );
}

import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { CONNECTOR_OPTIONS, VEHICLE_OPTIONS } from "@/lib/spot-options";
import type { SpotRow } from "@/types/database";

function InfoTooltip({ help }: { help: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="More info"
        >
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{help}</TooltipContent>
    </Tooltip>
  );
}

function SpecRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5 text-foreground">{children}</div>
    </div>
  );
}

export function SpotSpecsSection({ spot }: { spot: SpotRow }) {
  const showParking = spot.spot_type === "parking" || spot.spot_type === "both";
  const showCharger = spot.spot_type === "charger" || spot.spot_type === "both";

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-foreground">What this spot offers</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        {spot.vehicle_types.length > 0 ? (
          <SpecRow label="Vehicle types">
            {spot.vehicle_types
              .map((v) => VEHICLE_OPTIONS.find((o) => o.value === v)?.label ?? v)
              .join(", ")}
          </SpecRow>
        ) : null}

        {showParking && spot.covered !== null ? (
          <SpecRow label="Parking">
            {spot.covered ? "Covered" : "Open"}
            <InfoTooltip
              help={
                spot.covered
                  ? "This spot is covered — shaded from sun and rain."
                  : "This spot is in the open, without a roof."
              }
            />
          </SpecRow>
        ) : null}

        {showParking && spot.slots ? (
          <SpecRow label="Slots available">
            {spot.slots} vehicle{spot.slots > 1 ? "s" : ""}
            <InfoTooltip help="How many vehicles can park here at the same time." />
          </SpecRow>
        ) : null}

        {showCharger && spot.connector_types.length > 0 ? (
          <SpecRow label="Connector types">
            {spot.connector_types.map((type) => {
              const meta = CONNECTOR_OPTIONS.find((o) => o.value === type);
              return (
                <span key={type} className="inline-flex items-center gap-1">
                  <Badge variant="outline">{meta?.label ?? type}</Badge>
                  {meta ? <InfoTooltip help={meta.help} /> : null}
                </span>
              );
            })}
          </SpecRow>
        ) : null}

        {showCharger && spot.power_kw ? (
          <SpecRow label="Charger power">
            {spot.power_kw} kW
            <InfoTooltip help="Higher kW means your vehicle charges faster." />
          </SpecRow>
        ) : null}
      </div>

      {spot.size_notes ? (
        <p className="text-sm text-muted-foreground">{spot.size_notes}</p>
      ) : null}
    </div>
  );
}

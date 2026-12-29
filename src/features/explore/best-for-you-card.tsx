"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SpotImage } from "@/components/shared/spot-image";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { PricePin } from "@/components/shared/price-pin";
import { AvailableDot } from "@/components/shared/available-dot";
import { formatDistance, walkingMinutes, isWalkable, distanceKm } from "@/lib/geo";
import { vehicleFitsSpot, type VehicleProfile } from "@/lib/vehicles";
import { getISTParts } from "@/lib/datetime";
import { createBookingAction } from "@/features/booking/actions";
import { windowsForDay, findFirstAvailableSlot, MIN_BOOKING_HOURS } from "@/features/booking/availability";
import { availableUntilLabel, type ExploreSpot } from "./queries";

// Picks a 1-hour slot starting now (rounded to the next 30 minutes) within
// today's availability window — the server re-validates everything (it may
// reject with "slot_taken" if someone else just grabbed it). Availability
// windows and the dateKey the server expects are both IST wall-clock, so
// "now" has to be computed in IST too (getISTParts), never the device's
// local getHours()/getDay() — otherwise a device set to a different
// timezone would quick-book the wrong actual time (and sometimes the wrong
// calendar day).
function computeQuickSlot(spot: ExploreSpot, now: Date): { dateKey: string; start: string; end: string } | null {
  const parts = getISTParts(now);
  const nowMinutes = parts.hour * 60 + parts.minute;
  const roundedMinutes = Math.ceil(nowMinutes / 30) * 30;
  const windows = windowsForDay(spot.availability, parts.dayOfWeek);
  const slot = findFirstAvailableSlot(windows, [], MIN_BOOKING_HOURS * 60, roundedMinutes);
  if (!slot) return null;

  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return { dateKey: `${parts.year}-${month}-${day}`, start: slot.start, end: slot.end };
}

export function BestForYouCard({
  spot,
  userLocation,
  viewerVehicle,
}: {
  spot: ExploreSpot;
  userLocation: { lat: number; lng: number } | null;
  viewerVehicle: VehicleProfile | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<AsyncButtonStatus>("idle");

  const distance = userLocation ? distanceKm(userLocation.lat, userLocation.lng, spot.lat, spot.lng) : null;
  const freeTill = availableUntilLabel(spot);
  const fits = viewerVehicle && vehicleFitsSpot(viewerVehicle, spot);

  async function handleReserve() {
    const needsConnector = spot.spot_type === "charger" || spot.spot_type === "both";
    const vehicleType =
      viewerVehicle && spot.vehicle_types.includes(viewerVehicle.category)
        ? viewerVehicle.category
        : spot.vehicle_types[0];
    const slot = computeQuickSlot(spot, new Date());

    if (!vehicleType || !slot) {
      router.push(`/spots/${spot.id}`);
      return;
    }

    const connectorType = needsConnector
      ? viewerVehicle?.connector && spot.connector_types.includes(viewerVehicle.connector)
        ? viewerVehicle.connector
        : (spot.connector_types[0] ?? null)
      : null;

    setStatus("loading");
    const result = await createBookingAction({
      spotId: spot.id,
      dateKey: slot.dateKey,
      startTime: slot.start,
      endTime: slot.end,
      vehicleType,
      connectorType,
    });

    if (!result.ok) {
      setStatus("idle");
      if (result.code === "slot_taken") {
        toast.info("That slot just got taken", {
          description: "Opening the spot so you can pick another time.",
        });
      } else {
        toast.error("Couldn't reserve this one", { description: result.error });
      }
      router.push(`/spots/${spot.id}`);
      return;
    }

    setStatus("success");
    setTimeout(() => router.push(`/checkout/${result.data.bookingId}`), 350);
  }

  return (
    <Card className="overflow-hidden ring-1 ring-primary/30">
      <div className="flex items-center gap-1.5 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
        <Sparkles className="size-3.5" aria-hidden="true" />
        Best for you right now
        <AvailableDot className="ml-auto" />
      </div>
      <div className="flex gap-3 p-3">
        <Link
          href={`/spots/${spot.id}`}
          className="relative size-20 shrink-0 overflow-hidden rounded-lg sm:size-24"
        >
          <SpotImage src={spot.photos[0]} alt="" category={spot.spot_type} sizes="96px" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link
            href={`/spots/${spot.id}`}
            className="line-clamp-1 text-sm font-medium text-foreground hover:underline"
          >
            {spot.title}
          </Link>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {[spot.locality, spot.city].filter(Boolean).join(", ")}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {distance !== null ? (
              <span>{isWalkable(distance) ? `${walkingMinutes(distance)} min walk` : formatDistance(distance)}</span>
            ) : null}
            {freeTill ? <span>{distance !== null ? "·" : null} {freeTill}</span> : null}
          </div>
          {fits ? (
            <p className="text-xs font-medium text-primary">Fits your {viewerVehicle!.shortLabel}</p>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <PricePin amount={spot.price_per_hour} />
            <AsyncButton
              status={status}
              onErrorSettled={() => setStatus("idle")}
              onClick={handleReserve}
              idleLabel="Reserve"
              loadingLabel="Reserving…"
              successLabel="Reserved"
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

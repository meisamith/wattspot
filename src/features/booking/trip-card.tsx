"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MapPin, Navigation, ChevronDown, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SpotImage } from "@/components/shared/spot-image";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { cn } from "@/lib/utils";
import { formatCountdownUntil, formatDateTimeIST } from "@/lib/datetime";
import { markArrivedAction, extendBookingAction } from "./actions";
import type { BookingWithSpot } from "./queries";

function timeLeftLabel(endAtIso: string, now: Date): string {
  const label = formatCountdownUntil(endAtIso, now);
  return label === "Starting now" ? "Wrapping up" : `${label} left`;
}

export function TripCard({
  booking,
  canExtend,
}: {
  booking: BookingWithSpot;
  canExtend: boolean;
}) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [notesOpen, setNotesOpen] = useState(false);
  const [arriving, setArriving] = useState(false);
  const [extendStatus, setExtendStatus] = useState<AsyncButtonStatus>("idle");

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const started = now.getTime() >= new Date(booking.start_at).getTime();
  const phase = started || booking.arrived_at ? "during" : "before";
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${booking.spots.lat},${booking.spots.lng}`;

  async function handleArrived() {
    setArriving(true);
    const result = await markArrivedAction(booking.id);
    setArriving(false);
    if (!result.ok) {
      toast.error("Couldn't update this", { description: result.error });
      return;
    }
    router.refresh();
  }

  async function handleExtend() {
    setExtendStatus("loading");
    const result = await extendBookingAction(booking.id);
    if (!result.ok) {
      setExtendStatus("idle");
      if (result.code === "slot_taken") {
        toast.info("That slot just got taken", { description: "Someone else booked it first." });
      } else {
        toast.error("Couldn't extend", { description: result.error });
      }
      return;
    }
    setExtendStatus("success");
    setTimeout(() => router.push(`/checkout/${result.data.newBookingId}`), 350);
  }

  return (
    <Card className="overflow-hidden ring-1 ring-primary/30">
      <div className="flex gap-4 p-4 sm:p-5">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24">
          <SpotImage src={booking.spots.photos[0]} alt="" category={booking.spots.spot_type} sizes="96px" />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs font-medium tracking-wide text-primary uppercase">
            {phase === "before" ? `Next up · ${formatCountdownUntil(booking.start_at, now)}` : timeLeftLabel(booking.end_at, now)}
          </p>
          <h3 className="line-clamp-1 font-semibold text-foreground">{booking.spots.title}</h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">
              {[booking.spots.locality, booking.spots.city].filter(Boolean).join(", ")}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">{formatDateTimeIST(booking.start_at)}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="outline" size="sm" asChild>
              <a href={directionsUrl} target="_blank" rel="noreferrer">
                <Navigation className="size-3.5" />
                Get directions
              </a>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/bookings/${booking.id}`}>View booking</Link>
            </Button>

            {phase === "before" ? (
              <AsyncButton
                status={arriving ? "loading" : "idle"}
                onClick={handleArrived}
                idleLabel="I've arrived"
                loadingLabel="Updating…"
              />
            ) : (
              <>
                {booking.arrived_at ? (
                  <span className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-primary">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Arrived
                  </span>
                ) : null}
                {canExtend ? (
                  <AsyncButton
                    status={extendStatus}
                    onErrorSettled={() => setExtendStatus("idle")}
                    onClick={handleExtend}
                    idleLabel="Extend 30 min"
                    loadingLabel="Extending…"
                    successLabel="Reserved"
                  />
                ) : null}
              </>
            )}
          </div>

          {phase === "before" && booking.spots.arrival_notes ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setNotesOpen((o) => !o)}
                className="flex items-center gap-1 text-sm font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-expanded={notesOpen}
              >
                How to find the spot
                <ChevronDown className={cn("size-3.5 transition-transform", notesOpen && "rotate-180")} aria-hidden="true" />
              </button>
              {notesOpen ? (
                <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{booking.spots.arrival_notes}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

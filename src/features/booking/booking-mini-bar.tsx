"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpotImage } from "@/components/shared/spot-image";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { RateExperienceDialog } from "@/features/reviews/rate-dialog";
import { cn } from "@/lib/utils";
import { formatCountdownUntil } from "@/lib/datetime";
import { markArrivedAction, extendBookingAction } from "./actions";
import type { BookingWithSpot } from "./queries";

type Phase = "upcoming" | "arriving" | "active" | "ended";

const ARRIVING_WINDOW_MS = 30 * 60 * 1000;

function computePhase(booking: BookingWithSpot, now: number): Phase {
  if (booking.status === "completed") return "ended";
  const start = new Date(booking.start_at).getTime();
  const end = new Date(booking.end_at).getTime();
  if (now >= end) return "ended";
  if (now >= start) return "active";
  if (start - now <= ARRIVING_WINDOW_MS) return "arriving";
  return "upcoming";
}

function statusLabel(phase: Phase, booking: BookingWithSpot, now: Date): string {
  if (phase === "ended") return "Rate your visit";
  if (phase === "active") {
    const label = formatCountdownUntil(booking.end_at, now);
    return label === "Starting now" ? "Wrapping up" : `${label} left`;
  }
  const label = formatCountdownUntil(booking.start_at, now);
  return label === "Starting now" ? "Starting now" : `Starts in ${label}`;
}

/**
 * A slim, music-mini-player-style bar attached to the top of the home
 * page's bottom sheet — tapping it opens the full booking, a dedicated
 * button on the right handles whatever's most relevant for the current
 * phase (unchanged from the booking card everywhere else: Directions,
 * I've arrived, Extend 30 min, or Rate).
 */
export function BookingMiniBar({
  booking,
  canExtend,
  className,
}: {
  booking: BookingWithSpot;
  canExtend: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [arriving, setArriving] = useState(false);
  const [extendStatus, setExtendStatus] = useState<AsyncButtonStatus>("idle");

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(interval);
  }, []);

  const phase = computePhase(booking, now.getTime());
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
    <div
      className={cn(
        "flex items-center gap-3 border-b border-border bg-card px-4 py-2.5 shadow-sm",
        className,
      )}
    >
      {/* The Link wraps exactly the photo+name+status — not an absolutely
          positioned sibling behind them. A click on the photo or text is a
          click *inside* this Link (it bubbles through its own ancestor
          chain), so it always navigates; an invisible same-size overlay
          sibling would only "look" clickable there; a tap on the photo div
          itself has no handler of its own and nothing to bubble into,
          since the Link isn't its ancestor. */}
      <Link
        href={`/bookings/${booking.id}`}
        aria-label={`Open booking for ${booking.spots.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="size-11 shrink-0 overflow-hidden rounded-lg">
          <SpotImage src={booking.spots.photos[0]} alt="" category={booking.spots.spot_type} sizes="44px" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{booking.spots.title}</p>
          <p className="truncate text-xs text-muted-foreground">{statusLabel(phase, booking, now)}</p>
        </div>
      </Link>

      <div className="shrink-0">
        {phase === "upcoming" ? (
          <Button asChild size="sm" variant="outline">
            <a href={directionsUrl} target="_blank" rel="noreferrer">
              <Navigation className="size-3.5" />
              Directions
            </a>
          </Button>
        ) : phase === "arriving" ? (
          <AsyncButton
            status={arriving ? "loading" : "idle"}
            onClick={handleArrived}
            idleLabel="I've arrived"
            loadingLabel="Updating…"
            size="sm"
          />
        ) : phase === "active" ? (
          canExtend ? (
            <AsyncButton
              status={extendStatus}
              onErrorSettled={() => setExtendStatus("idle")}
              onClick={handleExtend}
              idleLabel="Extend 30 min"
              loadingLabel="Extending…"
              successLabel="Reserved"
              size="sm"
            />
          ) : null
        ) : (
          <RateExperienceDialog
            bookingId={booking.id}
            spotTitle={booking.spots.title}
            trigger={
              <Button size="sm" variant="outline">
                Rate
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

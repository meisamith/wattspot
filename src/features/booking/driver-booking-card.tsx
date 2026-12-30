"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HoldToConfirmButton } from "@/components/shared/hold-to-confirm-button";
import { SpotImage } from "@/components/shared/spot-image";
import { formatDateTimeIST } from "@/lib/datetime";
import { formatRupees } from "@/lib/money";
import { BookingStatusBadge } from "./status-badge";
import { isEligibleForFreeCancellation } from "./availability";
import { cancelBookingAction } from "./actions";
import { RateExperienceDialog } from "@/features/reviews/rate-dialog";
import type { BookingWithSpot } from "./queries";

export function DriverBookingCard({
  booking,
  showBookAgain = false,
}: {
  booking: BookingWithSpot;
  showBookAgain?: boolean;
}) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState(false);

  const canCancel = booking.status === "pending" || booking.status === "confirmed";
  const freeCancel = isEligibleForFreeCancellation(booking.start_at);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${booking.spots.lat},${booking.spots.lng}`;

  async function handleCancel() {
    setCancelling(true);
    const result = await cancelBookingAction(booking.id);
    setCancelling(false);

    if (!result.ok) {
      toast.error("Couldn't cancel", { description: result.error });
      return;
    }

    toast.success(
      booking.status === "confirmed" && freeCancel ? "Booking cancelled — refund on its way" : "Booking cancelled",
    );
    router.refresh();
  }

  return (
    <Card data-testid={`booking-card-${booking.id}`} className="overflow-hidden ring-1 ring-foreground/10">
      <div className="flex gap-3 p-3 sm:p-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24">
          <SpotImage src={booking.spots.photos[0]} alt="" category={booking.spots.spot_type} sizes="96px" />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-medium text-foreground">{booking.spots.title}</h3>
            <BookingStatusBadge status={booking.status} />
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">
              {[booking.spots.locality, booking.spots.city].filter(Boolean).join(", ")}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">{formatDateTimeIST(booking.start_at)}</p>
          <p className="font-semibold text-foreground">₹{formatRupees(booking.total)}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="outline" size="sm" asChild>
              <Link href={booking.status === "pending" ? `/checkout/${booking.id}` : `/bookings/${booking.id}`}>
                {booking.status === "pending" ? "Complete payment" : "View"}
              </Link>
            </Button>

            {booking.status === "confirmed" || booking.status === "completed" ? (
              <Button variant="outline" size="sm" asChild>
                <a href={directionsUrl} target="_blank" rel="noreferrer">
                  <Navigation className="size-3.5" />
                  Directions
                </a>
              </Button>
            ) : null}

            {booking.status === "completed" && !booking.hasReview ? (
              <RateExperienceDialog
                bookingId={booking.id}
                spotTitle={booking.spots.title}
                trigger={
                  <Button variant="outline" size="sm">
                    Rate your experience
                  </Button>
                }
              />
            ) : null}

            {showBookAgain && booking.status === "completed" ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/spots/${booking.spot_id}`}>Book again</Link>
              </Button>
            ) : null}

            {canCancel ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                    Cancel
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72">
                  <p id={`cancel-consequence-${booking.id}`} className="text-sm text-foreground">
                    {booking.status === "pending"
                      ? "This hold hasn't been paid for yet — cancelling frees the slot immediately."
                      : freeCancel
                        ? "You're more than 2 hours from the start time, so you'll get a full refund."
                        : "This is within 2 hours of the start time, so this booking isn't eligible for a refund."}
                  </p>
                  <HoldToConfirmButton
                    label="Hold to cancel booking"
                    holdingLabel="Keep holding…"
                    onConfirm={handleCancel}
                    pending={cancelling}
                    descriptionId={`cancel-consequence-${booking.id}`}
                  />
                </PopoverContent>
              </Popover>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}

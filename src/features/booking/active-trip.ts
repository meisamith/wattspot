import type { createClient } from "@/lib/supabase/server";
import { getDriverBookings, type BookingWithSpot } from "./queries";
import { getExtendEligibility } from "./trip";

const RATE_WINDOW_HOURS = 3;

export type ActiveTripPillData = {
  booking: BookingWithSpot;
  canExtend: boolean;
};

/**
 * The one booking (if any) worth floating over the home page map: whichever
 * confirmed booking is soonest to start or already in progress, or — once
 * nothing is live — the most recently ended booking still waiting on a
 * review, so there's a brief "Rate" nudge before the pill goes away for
 * good. Never more than one at a time; never anything older than a few
 * hours (nobody wants a week-old "rate this" pill cluttering the map).
 */
export async function getActiveTripForPill(
  supabase: Awaited<ReturnType<typeof createClient>>,
  driverId: string,
): Promise<ActiveTripPillData | null> {
  const bookings = await getDriverBookings(driverId);
  const now = Date.now();

  const live = bookings
    .filter((b) => b.status === "confirmed" && new Date(b.end_at).getTime() > now)
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())[0];

  if (live) {
    const canExtend = !!(await getExtendEligibility(supabase, live));
    return { booking: live, canExtend };
  }

  const rateWindowMs = RATE_WINDOW_HOURS * 60 * 60 * 1000;
  const recentlyEnded = bookings
    .filter(
      (b) => b.status === "completed" && !b.hasReview && now - new Date(b.end_at).getTime() <= rateWindowMs,
    )
    .sort((a, b) => new Date(b.end_at).getTime() - new Date(a.end_at).getTime())[0];

  return recentlyEnded ? { booking: recentlyEnded, canExtend: false } : null;
}

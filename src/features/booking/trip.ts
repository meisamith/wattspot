import { createClient } from "@/lib/supabase/server";
import { getISTParts } from "@/lib/datetime";
import { windowsForDay, isWithinWindows, overlapsAny, bookingToDayRange, dateKeyOf } from "./availability";
import type { BookingWithSpot } from "./queries";

export type ExtendEligibility = { newEndAt: string } | null;

// Whether the 30 minutes right after this booking are free to book — checked
// against the spot's own availability hours and every other pending/confirmed
// booking for it. Used purely to decide whether to show "Extend 30 min" at
// all; the server re-checks everything again when the extension is created.
export async function getExtendEligibility(
  supabase: Awaited<ReturnType<typeof createClient>>,
  booking: BookingWithSpot,
): Promise<ExtendEligibility> {
  if (booking.status !== "confirmed") return null;

  const now = new Date();
  const endAt = new Date(booking.end_at);
  if (endAt.getTime() <= now.getTime()) return null;

  const newEndAt = new Date(endAt.getTime() + 30 * 60 * 1000);
  const endParts = getISTParts(endAt);
  const endMin = endParts.hour * 60 + endParts.minute;
  const newEndMin = endMin + 30;

  const { data: availability } = await supabase
    .from("availability")
    .select("day_of_week, start_time, end_time")
    .eq("spot_id", booking.spot_id);

  const windows = windowsForDay(availability ?? [], endParts.dayOfWeek);
  if (!isWithinWindows(windows, endMin, newEndMin)) return null;

  const { data: others } = await supabase
    .from("bookings")
    .select("start_at, end_at")
    .eq("spot_id", booking.spot_id)
    .in("status", ["pending", "confirmed"])
    .neq("id", booking.id);

  const dateKey = dateKeyOf(endParts.year, endParts.month, endParts.day);
  const ranges = (others ?? [])
    .map((b) => bookingToDayRange(b, dateKey))
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (overlapsAny(ranges, endMin, newEndMin)) return null;

  return { newEndAt: newEndAt.toISOString() };
}

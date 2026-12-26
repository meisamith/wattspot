import { createClient } from "@/lib/supabase/server";
import { runBookingMaintenance } from "./maintenance";
import type { BookingRow, SpotRow } from "@/types/database";

export async function getUpcomingBookingsForSpot(
  spotId: string,
): Promise<{ start_at: string; end_at: string }[]> {
  const supabase = await createClient();
  await runBookingMaintenance(supabase);

  const { data } = await supabase
    .from("bookings")
    .select("start_at, end_at")
    .eq("spot_id", spotId)
    .in("status", ["pending", "confirmed"])
    .gte("end_at", new Date().toISOString());

  return data ?? [];
}

export type BookingWithSpot = BookingRow & { spots: SpotRow; hasReview: boolean };

async function reviewedBookingIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookingIds: string[],
): Promise<Set<string>> {
  if (bookingIds.length === 0) return new Set();
  const { data } = await supabase.from("reviews").select("booking_id").in("booking_id", bookingIds);
  return new Set((data ?? []).map((r) => r.booking_id));
}

export async function getBookingWithSpot(bookingId: string): Promise<BookingWithSpot | null> {
  const supabase = await createClient();
  await runBookingMaintenance(supabase);

  const { data } = await supabase
    .from("bookings")
    .select("*, spots(*)")
    .eq("id", bookingId)
    .maybeSingle();

  if (!data) return null;
  const reviewed = await reviewedBookingIds(supabase, [data.id]);
  return { ...data, hasReview: reviewed.has(data.id) } as BookingWithSpot;
}

export async function getDriverBookings(driverId: string): Promise<BookingWithSpot[]> {
  const supabase = await createClient();
  await runBookingMaintenance(supabase);

  const { data } = await supabase
    .from("bookings")
    .select("*, spots(*)")
    .eq("driver_id", driverId)
    .order("start_at", { ascending: false })
    .limit(50);

  const bookings = (data ?? []) as (BookingRow & { spots: SpotRow })[];
  const reviewed = await reviewedBookingIds(
    supabase,
    bookings.map((b) => b.id),
  );
  return bookings.map((b) => ({ ...b, hasReview: reviewed.has(b.id) }));
}

export type HostBookingRow = BookingRow & {
  spots: SpotRow;
  driver: { full_name: string | null; avatar_url: string | null } | null;
};

export async function getHostBookings(hostId: string): Promise<HostBookingRow[]> {
  const supabase = await createClient();
  await runBookingMaintenance(supabase);

  const { data } = await supabase
    .from("bookings")
    .select("*, spots!inner(*), driver:profiles(full_name, avatar_url)")
    .eq("spots.host_id", hostId)
    .order("start_at", { ascending: false })
    .limit(50);

  return (data ?? []) as unknown as HostBookingRow[];
}

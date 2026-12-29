"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { refundRazorpayPayment } from "@/lib/razorpay";
import { computeBookingPrice, rupeesToPaise } from "@/lib/money";
import { getISTParts } from "@/lib/datetime";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { safeDbErrorMessage } from "@/lib/safe-error";
import { formatDuration } from "@/lib/time-format";
import { createBookingSchema, type CreateBookingInput } from "./schemas";
import {
  windowsForDay,
  isWithinWindows,
  overlapsAny,
  bookingToDayRange,
  istWallTimeToDate,
  timeToMinutes,
  isEligibleForFreeCancellation,
  MIN_BOOKING_HOURS,
  MAX_BOOKING_HOURS,
} from "./availability";
import { runBookingMaintenance } from "./maintenance";
import { getExtendEligibility } from "./trip";
import type { BookingWithSpot } from "./queries";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: "slot_taken" };

function fail(error: string, code?: "slot_taken"): ActionResult<never> {
  return { ok: false, error, code };
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_PENDING_BOOKINGS = 3;

export async function createBookingAction(
  input: CreateBookingInput,
): Promise<ActionResult<{ bookingId: string }>> {
  const parsed = createBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check your selection and try again.");
  }
  const { spotId, dateKey, startTime, endTime, vehicleType, connectorType } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in to book this spot.");

  if (!(await checkRateLimit(supabase, `booking:${user.id}`, 10, 600))) {
    return fail(rateLimitMessage("a few minutes"));
  }

  await runBookingMaintenance(supabase);

  const { count: pendingCount } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("driver_id", user.id)
    .eq("status", "pending");

  if ((pendingCount ?? 0) >= MAX_PENDING_BOOKINGS) {
    return fail(
      "You have a few unpaid holds already — pay or let one expire before booking another.",
    );
  }

  const { data: spot, error: spotError } = await supabase
    .from("spots")
    .select("*")
    .eq("id", spotId)
    .eq("is_active", true)
    .maybeSingle();

  if (spotError || !spot) return fail("This spot isn't available anymore.");
  if (spot.host_id === user.id) return fail("You can't book your own listing.");

  if (!spot.vehicle_types.includes(vehicleType)) {
    return fail("That vehicle type isn't supported at this spot.");
  }

  const needsConnector = spot.spot_type === "charger" || spot.spot_type === "both";
  if (needsConnector && (!connectorType || !spot.connector_types.includes(connectorType))) {
    return fail("Pick a connector this spot supports.");
  }

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const hours = (endMin - startMin) / 60;

  if (endMin <= startMin) return fail("End time must be after start time.");
  if (hours < MIN_BOOKING_HOURS || hours > MAX_BOOKING_HOURS) {
    return fail(
      `Bookings must be between ${formatDuration(MIN_BOOKING_HOURS)} and ${formatDuration(MAX_BOOKING_HOURS)}.`,
    );
  }

  const startAt = istWallTimeToDate(dateKey, startTime);
  const endAt = istWallTimeToDate(dateKey, endTime);
  const now = new Date();

  if (startAt.getTime() <= now.getTime()) return fail("Pick a time in the future.");
  if (startAt.getTime() > now.getTime() + THIRTY_DAYS_MS) {
    return fail("Bookings can only be made up to 30 days ahead.");
  }

  const { data: availability } = await supabase
    .from("availability")
    .select("*")
    .eq("spot_id", spotId);

  const dayOfWeek = getISTParts(startAt).dayOfWeek;
  const windows = windowsForDay(availability ?? [], dayOfWeek);
  if (windows.length === 0 || !isWithinWindows(windows, startMin, endMin)) {
    return fail("That time is outside the host's available hours.");
  }

  const { data: existingBookings } = await supabase
    .from("bookings")
    .select("start_at, end_at")
    .eq("spot_id", spotId)
    .in("status", ["pending", "confirmed"]);

  const bookedRanges = (existingBookings ?? [])
    .map((b) => bookingToDayRange(b, dateKey))
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (overlapsAny(bookedRanges, startMin, endMin)) {
    return fail("Sorry, someone just booked that slot. Pick another time.", "slot_taken");
  }

  const price = computeBookingPrice(spot.price_per_hour, hours);

  const { data: booking, error: insertError } = await supabase
    .from("bookings")
    .insert({
      spot_id: spotId,
      driver_id: user.id,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      hours,
      subtotal: price.subtotal,
      platform_fee: price.platformFee,
      total: price.total,
      host_payout: price.hostPayout,
      vehicle_type: vehicleType,
      connector_type: needsConnector ? connectorType : null,
      razorpay_order_id: null,
      razorpay_payment_id: null,
    })
    .select("id")
    .single();

  if (insertError || !booking) {
    // Postgres exclusion_violation — someone else grabbed this exact window
    // between our overlap check and the insert.
    if (insertError?.code === "23P01") {
      return fail("Sorry, someone just booked that slot. Pick another time.", "slot_taken");
    }
    return fail(safeDbErrorMessage(insertError, "Couldn't create your booking. Please try again."));
  }

  return { ok: true, data: { bookingId: booking.id } };
}

export async function cancelBookingAction(bookingId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return fail("Booking not found.");
  if (booking.driver_id !== user.id) return fail("You can only cancel your own bookings.");
  if (booking.status === "cancelled") return { ok: true, data: undefined };
  if (booking.status === "completed") return fail("This booking has already finished.");

  const admin = createAdminClient();
  const shouldRefund =
    booking.status === "confirmed" &&
    !!booking.razorpay_payment_id &&
    isEligibleForFreeCancellation(booking.start_at);

  // Compare-and-swap on the status we actually read, guarding against two
  // real races: (1) a payment verification call confirming this same
  // booking between our read and this write, which would otherwise let a
  // "cancel" silently clobber a just-paid booking with no refund; and (2)
  // two concurrent cancel clicks both deciding to refund, which would
  // otherwise both call Razorpay. Claiming the status change atomically
  // first means only one caller ever proceeds to issue a refund.
  const { data: claimed, error: claimError } = await admin
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", bookingId)
    .eq("status", booking.status)
    .select("id");

  if (claimError) return fail(safeDbErrorMessage(claimError));
  if (!claimed || claimed.length === 0) {
    return fail("This booking just changed — please refresh and try again.");
  }

  if (shouldRefund) {
    try {
      const refund = await refundRazorpayPayment(
        booking.razorpay_payment_id as string,
        rupeesToPaise(booking.total),
      );
      await admin.from("bookings").update({ razorpay_refund_id: refund.id }).eq("id", bookingId);
    } catch (err) {
      // The booking is already cancelled at this point — only the refund
      // call itself failed. Surface a generic message (the thrown error can
      // embed Razorpay's raw API response body) rather than silently
      // eating it, but don't revert the cancellation.
      console.error(err);
      return fail("Cancelled, but the refund failed. Please contact support.");
    }
  }

  return { ok: true, data: undefined };
}

export async function markArrivedAction(bookingId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { data: booking } = await supabase
    .from("bookings")
    .select("driver_id, status")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return fail("Booking not found.");
  if (booking.driver_id !== user.id) return fail("You can only update your own bookings.");
  if (booking.status !== "confirmed") return fail("This booking isn't active.");

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("bookings")
    .update({ arrived_at: new Date().toISOString() })
    .eq("id", bookingId)
    .select("id");

  if (error) return fail(safeDbErrorMessage(error));
  if (!data || data.length === 0) return fail("Couldn't update this booking. Please try again.");
  return { ok: true, data: undefined };
}

// Books the 30 minutes right after an active booking as a brand new booking
// at the same spot — it goes through checkout and Razorpay exactly like any
// other booking, so "extending" charges the difference through the normal
// payment flow without ever touching the original booking's price or status.
export async function extendBookingAction(
  bookingId: string,
): Promise<ActionResult<{ newBookingId: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { data: booking } = await supabase
    .from("bookings")
    .select("*, spots(*)")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return fail("Booking not found.");
  const typedBooking = booking as unknown as BookingWithSpot;
  if (typedBooking.driver_id !== user.id) return fail("You can only extend your own bookings.");

  const eligibility = await getExtendEligibility(supabase, typedBooking);
  if (!eligibility) return fail("That slot isn't free anymore.");

  const spot = typedBooking.spots;
  const endAt = new Date(typedBooking.end_at);
  const newEndAt = new Date(eligibility.newEndAt);
  const hours = 0.5;
  const price = computeBookingPrice(spot.price_per_hour, hours);

  const { data: newBooking, error } = await supabase
    .from("bookings")
    .insert({
      spot_id: spot.id,
      driver_id: user.id,
      start_at: endAt.toISOString(),
      end_at: newEndAt.toISOString(),
      hours,
      subtotal: price.subtotal,
      platform_fee: price.platformFee,
      total: price.total,
      host_payout: price.hostPayout,
      vehicle_type: typedBooking.vehicle_type,
      connector_type: typedBooking.connector_type,
      razorpay_order_id: null,
      razorpay_payment_id: null,
    })
    .select("id")
    .single();

  if (error || !newBooking) {
    if (error?.code === "23P01") {
      return fail("Sorry, that slot was just taken.", "slot_taken");
    }
    return fail(safeDbErrorMessage(error, "Couldn't extend your booking. Please try again."));
  }

  return { ok: true, data: { newBookingId: newBooking.id } };
}

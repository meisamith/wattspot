"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { safeDbErrorMessage } from "@/lib/safe-error";
import { createReviewSchema, type CreateReviewInput } from "./schemas";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

export async function createReviewAction(input: CreateReviewInput): Promise<ActionResult> {
  const parsed = createReviewSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check your rating and try again.");
  }
  const { bookingId, rating, comment } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in to leave a review.");

  if (!(await checkRateLimit(supabase, `review:${user.id}`, 20, 3600))) {
    return fail(rateLimitMessage("an hour"));
  }

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, spot_id, driver_id, status")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || booking.driver_id !== user.id) return fail("Booking not found.");
  if (booking.status !== "completed") {
    return fail("You can only review a booking after it's complete.");
  }

  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("booking_id", bookingId)
    .maybeSingle();
  if (existing) return fail("You've already reviewed this booking.");

  const { error } = await supabase.from("reviews").insert({
    booking_id: bookingId,
    spot_id: booking.spot_id,
    driver_id: user.id,
    rating,
    comment: comment || null,
  });

  if (error) {
    if (error.code === "23505") return fail("You've already reviewed this booking.");
    return fail(safeDbErrorMessage(error));
  }

  revalidatePath("/bookings");
  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath(`/spots/${booking.spot_id}`);

  return { ok: true, data: undefined };
}

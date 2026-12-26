import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRazorpayOrder } from "@/lib/razorpay";
import { rupeesToPaise } from "@/lib/money";
import { runBookingMaintenance } from "@/features/booking/maintenance";
import { checkRateLimit } from "@/lib/rate-limit";
import { isTrustedOrigin } from "@/lib/verify-origin";

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json({ error: "Request rejected." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const bookingId = typeof body?.bookingId === "string" ? body.bookingId : null;
  if (!bookingId) {
    return NextResponse.json({ error: "Missing bookingId." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Log in again to continue." }, { status: 401 });
  }

  if (!(await checkRateLimit(supabase, `payorder:${user.id}`, 15, 600))) {
    return NextResponse.json(
      { error: "You're doing that too often — please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  await runBookingMaintenance(supabase);

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || booking.driver_id !== user.id) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (booking.status === "confirmed") {
    return NextResponse.json({ error: "This booking is already paid for.", alreadyPaid: true }, { status: 409 });
  }
  if (booking.status !== "pending") {
    return NextResponse.json(
      { error: "This hold has expired. Please pick a new time.", expired: true },
      { status: 409 },
    );
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    return NextResponse.json(
      { error: "Payments aren't set up yet. Please contact support." },
      { status: 500 },
    );
  }

  let orderId = booking.razorpay_order_id;

  if (!orderId) {
    try {
      const order = await createRazorpayOrder(rupeesToPaise(booking.total), booking.id);
      orderId = order.id;
    } catch (err) {
      // The thrown error can embed Razorpay's raw API response body — log
      // it server-side, don't forward it to the client.
      console.error(err);
      return NextResponse.json(
        { error: "Couldn't start payment. Please try again." },
        { status: 502 },
      );
    }

    const admin = createAdminClient();
    const { error: updateError } = await admin
      .from("bookings")
      .update({ razorpay_order_id: orderId })
      .eq("id", bookingId);
    if (updateError) {
      return NextResponse.json({ error: "Couldn't save the payment order. Please try again." }, { status: 500 });
    }
  }

  return NextResponse.json({
    orderId,
    amount: rupeesToPaise(booking.total),
    currency: "INR",
    keyId,
  });
}

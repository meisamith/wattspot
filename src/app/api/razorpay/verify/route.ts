import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { isTrustedOrigin } from "@/lib/verify-origin";

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json({ error: "Request rejected." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const bookingId = typeof body?.bookingId === "string" ? body.bookingId : null;
  const orderId = typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id : null;
  const paymentId = typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id : null;
  const signature = typeof body?.razorpay_signature === "string" ? body.razorpay_signature : null;

  if (!bookingId || !orderId || !paymentId || !signature) {
    return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Log in again to continue." }, { status: 401 });
  }

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || booking.driver_id !== user.id) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  // Idempotent: a retry (or the webhook winning the race) should just report success.
  if (booking.status === "confirmed") {
    return NextResponse.json({ ok: true });
  }

  if (booking.razorpay_order_id !== orderId) {
    return NextResponse.json({ error: "This payment doesn't match this booking." }, { status: 400 });
  }

  let signatureValid: boolean;
  try {
    signatureValid = verifyPaymentSignature(orderId, paymentId, signature);
  } catch {
    return NextResponse.json({ error: "Payments aren't configured correctly." }, { status: 500 });
  }

  if (!signatureValid) {
    return NextResponse.json({ error: "We couldn't verify that payment." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("bookings")
    .update({ status: "confirmed", razorpay_payment_id: paymentId })
    .eq("id", bookingId)
    .eq("status", "pending");

  if (error) {
    return NextResponse.json({ error: "Couldn't confirm your booking. Please contact support." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

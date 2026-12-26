import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookSignature } from "@/lib/razorpay";

// Fallback confirmation path for when a driver closes the tab mid-payment —
// Razorpay calls this directly, so there's no user session; every DB write
// here goes through the admin client. Configure this URL (and
// RAZORPAY_WEBHOOK_SECRET) under Razorpay dashboard -> Settings -> Webhooks
// once you're ready; until then this route is simply never called.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      // Fail closed in production — accepting unsigned webhook calls would
      // let anyone POST a fake "payment.captured" event and confirm bookings
      // for free. Only dev/preview is allowed to run without it configured.
      console.error("[razorpay webhook] RAZORPAY_WEBHOOK_SECRET is required in production.");
      return NextResponse.json({ error: "Webhook not configured." }, { status: 500 });
    }
    console.warn(
      "[razorpay webhook] RAZORPAY_WEBHOOK_SECRET isn't set — accepting without signature " +
        "verification. Set it before relying on this endpoint in production.",
    );
  } else if (!signature || !verifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const event = (payload as { event?: string })?.event;
  const paymentEntity = (
    payload as { payload?: { payment?: { entity?: { id?: string; order_id?: string } } } }
  )?.payload?.payment?.entity;

  if (event !== "payment.captured" && event !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;
  if (!orderId || !paymentId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from("bookings")
    .select("id, status")
    .eq("razorpay_order_id", orderId)
    .maybeSingle();

  if (!booking || booking.status !== "pending") {
    // Already confirmed (verify route won the race), expired, or unknown —
    // nothing to do, but still a healthy 200 so Razorpay doesn't retry.
    return NextResponse.json({ ok: true });
  }

  const { error } = await admin
    .from("bookings")
    .update({ status: "confirmed", razorpay_payment_id: paymentId })
    .eq("id", booking.id)
    .eq("status", "pending");

  if (error) {
    return NextResponse.json({ error: "Couldn't confirm the booking." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Scheduled cleanup: expires unpaid holds older than 10 minutes and marks
// past confirmed bookings completed. Safe to call anytime, by anyone or a
// cron job (e.g. Vercel Cron hitting this on a schedule) — it's pure
// idempotent maintenance, not a write any particular user needs to be
// authorized for.
export async function GET() {
  const admin = createAdminClient();
  const [expireResult, completeResult] = await Promise.all([
    admin.rpc("expire_pending_bookings"),
    admin.rpc("complete_past_bookings"),
  ]);

  if (expireResult.error || completeResult.error) {
    return NextResponse.json(
      { error: expireResult.error?.message ?? completeResult.error?.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}

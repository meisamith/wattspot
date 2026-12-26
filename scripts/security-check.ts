// Automated proof that the access-control hardening in
// supabase/migrations/0019_access_control_hardening.sql actually blocks the
// attacks it claims to. Run this AFTER applying supabase/all.sql.
//
// Uses only the public anon key + a real user's session (never the service
// role) for every *attack* attempt — exactly what a malicious browser
// console could do. The service-role client is only used to set up/tear
// down fixtures, never to perform the attack itself.
//
// Usage:
//   SECURITY_TEST_EMAIL=you@test.com SECURITY_TEST_PASSWORD=... npx tsx scripts/security-check.ts
//
// Needs a real signed-up account in this project — any logged-in user's
// account works, since every check here is about what *any* authenticated
// user can do, not anything specific to one account. Create a throwaway
// one via the app's own signup form if you don't have one handy.

import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./env";
import type { Database } from "../src/types/database";

loadEnvLocal();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const TEST_EMAIL = process.env.SECURITY_TEST_EMAIL;
const TEST_PASSWORD = process.env.SECURITY_TEST_PASSWORD;

if (!URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
if (!TEST_EMAIL || !TEST_PASSWORD) {
  console.error(
    "Missing SECURITY_TEST_EMAIL / SECURITY_TEST_PASSWORD — set them to a real account in this " +
      "project, e.g.:\n  SECURITY_TEST_EMAIL=you@test.com SECURITY_TEST_PASSWORD=... npx tsx scripts/security-check.ts",
  );
  process.exit(1);
}

let passCount = 0;
let failCount = 0;
let skipCount = 0;

function pass(label: string, detail?: string) {
  passCount++;
  console.log(`  PASS  ${label}${detail ? ` — ${detail}` : ""}`);
}
function fail(label: string, detail?: string) {
  failCount++;
  console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
}
function skip(label: string, reason: string) {
  skipCount++;
  console.log(`  SKIP  ${label} — ${reason}`);
}

async function main() {
  // The attacker's own client — anon key + their own real session. This is
  // exactly what anyone can build from a browser console: the anon key is
  // public by design, and signing in just requires an account of your own.
  const attacker = createClient<Database>(URL, ANON_KEY);
  const admin = createClient<Database>(URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: signIn, error: signInError } = await attacker.auth.signInWithPassword({
    email: TEST_EMAIL!,
    password: TEST_PASSWORD!,
  });
  if (signInError || !signIn.user) {
    console.error(
      `Couldn't sign in as ${TEST_EMAIL}. Set SECURITY_TEST_EMAIL/SECURITY_TEST_PASSWORD to a real ` +
        `account's credentials in this project, or create the account first.\n${signInError?.message ?? ""}`,
    );
    process.exit(1);
  }
  const userId = signIn.user.id;
  console.log(`Signed in as ${TEST_EMAIL} (${userId})\n`);

  // -----------------------------------------------------------------
  console.log("1. Self-promote to admin via direct profiles.update()");
  {
    const { error } = await attacker.from("profiles").update({ is_admin: true }).eq("id", userId);
    const { data: after } = await attacker.from("profiles").select("is_admin").eq("id", userId).single();

    if (error && after?.is_admin !== true) {
      pass("UPDATE profiles SET is_admin=true was rejected", error.message);
    } else {
      fail("is_admin could be set directly", `is_admin is now ${after?.is_admin}`);
      // Revert immediately if the attack somehow succeeded.
      await admin.from("profiles").update({ is_admin: false }).eq("id", userId);
    }
  }

  // -----------------------------------------------------------------
  console.log("\n2. Fake a 5-star / fake rating via spots.update() on avg_rating");
  {
    const { data: ownSpot } = await attacker.from("spots").select("id, avg_rating").eq("host_id", userId).limit(1).maybeSingle();
    if (!ownSpot) {
      skip("rewrite avg_rating on own spot", "test account doesn't host any spots — try a direct update on any spot id manually");
    } else {
      // Our own generated types don't even allow expressing this update (by
      // design — see src/types/database.ts) but a raw attacker wouldn't be
      // using our types, so this simulates the same call over plain REST.
      const { error } = await attacker
        .from("spots")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .update({ avg_rating: 5, review_count: 999 } as any)
        .eq("id", ownSpot.id);
      const { data: after } = await attacker.from("spots").select("avg_rating, review_count").eq("id", ownSpot.id).single();
      if (error && after?.review_count !== 999) {
        pass("UPDATE spots SET avg_rating/review_count was rejected", error.message);
      } else {
        fail("avg_rating/review_count could be set directly");
      }
    }
  }

  // -----------------------------------------------------------------
  console.log("\n3. Book a real spot for ₹1 by tampering the insert directly");
  {
    const { data: targetSpot } = await attacker
      .from("spots")
      .select("id, price_per_hour")
      .eq("is_active", true)
      .neq("host_id", userId)
      .limit(1)
      .maybeSingle();

    if (!targetSpot) {
      skip("tampered booking insert", "no active spot owned by someone else was found to book");
    } else {
      const startAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days out — unlikely to collide
      startAt.setUTCHours(10, 0, 0, 0);
      const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
      const realPrice = targetSpot.price_per_hour;

      const { data: booking, error } = await attacker
        .from("bookings")
        .insert({
          spot_id: targetSpot.id,
          driver_id: userId,
          start_at: startAt.toISOString(),
          end_at: endAt.toISOString(),
          hours: 1,
          subtotal: 1,
          platform_fee: 0,
          total: 1,
          host_payout: 1,
          status: "pending",
          razorpay_order_id: null,
          razorpay_payment_id: null,
        })
        .select("id, total, subtotal, host_payout")
        .single();

      if (error) {
        pass("tampered booking insert was rejected outright", error.message);
      } else if (booking.total === realPrice && booking.total !== 1) {
        pass(
          `booking was created, but the server recomputed the real price`,
          `tried to insert total=1, stored total=${booking.total} (spot's real price is ₹${realPrice}/hr)`,
        );
      } else {
        fail("booking was stored with the tampered price", `total=${booking.total}`);
      }

      // Cleanup either way — delete rather than wait for the 10-minute
      // auto-expiry, so this script can be re-run back to back.
      if (booking) await admin.from("bookings").delete().eq("id", booking.id);
    }
  }

  // -----------------------------------------------------------------
  console.log("\n4. Post a review on a spot you never booked, via spot_id spoofing");
  {
    const { data: targetSpot } = await admin.from("spots").select("id").neq("host_id", userId).limit(1).maybeSingle();
    const { data: otherSpot } = await admin.from("spots").select("id").neq("host_id", userId).limit(2);
    const decoySpotId = otherSpot?.[1]?.id ?? otherSpot?.[0]?.id;

    if (!targetSpot || !decoySpotId || decoySpotId === targetSpot.id) {
      skip("review spot_id spoofing", "couldn't find two distinct spots to use as fixtures");
    } else {
      // Fixture: a real completed booking for the test user, set up with
      // the service-role client (not part of the attack being measured).
      const { data: fixtureBooking, error: fixtureError } = await admin
        .from("bookings")
        .insert({
          spot_id: targetSpot.id,
          driver_id: userId,
          start_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          end_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
          hours: 1,
          subtotal: 10,
          platform_fee: 1.5,
          total: 10,
          host_payout: 8.5,
          status: "completed",
          razorpay_order_id: null,
          razorpay_payment_id: null,
        })
        .select("id")
        .single();

      if (fixtureError || !fixtureBooking) {
        skip("review spot_id spoofing", `couldn't set up a completed-booking fixture: ${fixtureError?.message}`);
      } else {
        const { data: review, error } = await attacker
          .from("reviews")
          .insert({
            booking_id: fixtureBooking.id,
            spot_id: decoySpotId, // attacker-chosen target, unrelated to the real booking
            driver_id: userId,
            rating: 1,
            comment: "attempted spot_id spoof",
          })
          .select("spot_id")
          .single();

        if (error) {
          pass("spoofed review insert was rejected outright", error.message);
        } else if (review.spot_id === targetSpot.id) {
          pass(
            "review was created, but spot_id was forced back to the real booking's spot",
            `tried spot_id=${decoySpotId}, stored spot_id=${review.spot_id}`,
          );
        } else {
          fail("review was stored against the attacker-chosen spot", `spot_id=${review.spot_id}`);
        }

        await admin.from("reviews").delete().eq("booking_id", fixtureBooking.id);
        await admin.from("bookings").delete().eq("id", fixtureBooking.id);
      }
    }
  }

  // -----------------------------------------------------------------
  console.log("\n5. Rewrite another user's notification");
  {
    const { error } = await attacker
      .from("notifications")
      .update({ title: "pwned", body: "pwned", link: "https://evil.example" })
      .eq("user_id", userId);
    // Even on your OWN notifications, only `read` should be writable.
    if (error) {
      pass("UPDATE notifications SET title/body/link was rejected", error.message);
    } else {
      fail("notification title/body/link could be rewritten directly");
    }
  }

  console.log(`\n${passCount} passed, ${failCount} failed, ${skipCount} skipped.`);
  await attacker.auth.signOut();
  process.exit(failCount > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

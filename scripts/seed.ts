import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./env";
import { CITY, SEED_SPOTS, type SeedSpot } from "./seed-data";
import { computeBookingPrice } from "../src/lib/money";
import type { Database } from "../src/types/database";

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.\n" +
      "Add SUPABASE_SERVICE_ROLE_KEY=<your service_role key> to .env.local (see .env.example) and try again.",
  );
  process.exit(1);
}

const supabase = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function buildAvailability(spotId: string, seed: SeedSpot) {
  const rows: { spot_id: string; day_of_week: number; start_time: string; end_time: string }[] = [];

  if (seed.schedule === "247") {
    for (let day = 0; day < 7; day++) {
      rows.push({ spot_id: spotId, day_of_week: day, start_time: "00:00", end_time: "23:59" });
    }
    return rows;
  }

  const days = seed.schedule === "weekdays" ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
  for (const day of days) {
    rows.push({
      spot_id: spotId,
      day_of_week: day,
      start_time: seed.hours!.start,
      end_time: seed.hours!.end,
    });
  }
  return rows;
}

async function seedReviews(spotId: string, hostId: string, seed: SeedSpot) {
  for (const review of seed.reviews) {
    const hours = 2;
    const subtotal = seed.pricePerHour * hours;
    const platformFee = Math.round(subtotal * 0.15);
    const hostPayout = subtotal - platformFee;
    const daysAgo = Math.floor(Math.random() * 60) + 3;
    const startAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    const endAt = new Date(startAt.getTime() + hours * 60 * 60 * 1000);

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        spot_id: spotId,
        driver_id: hostId,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        hours,
        subtotal,
        platform_fee: platformFee,
        total: subtotal,
        host_payout: hostPayout,
        status: "completed",
        razorpay_order_id: null,
        razorpay_payment_id: null,
      })
      .select("id")
      .single();

    if (bookingError || !booking) {
      console.error(`  ! Couldn't create a booking for a review: ${bookingError?.message}`);
      continue;
    }

    const { error: reviewError } = await supabase.from("reviews").insert({
      booking_id: booking.id,
      spot_id: spotId,
      driver_id: hostId,
      rating: review.rating,
      comment: review.comment,
    });

    if (reviewError) {
      console.error(`  ! Couldn't create a review: ${reviewError.message}`);
    }
  }
}

// Demo bookings for the host dashboard / admin tables — all owned by the
// first seeded host, all booked by the "test driver" account, all `is_demo`
// by inheritance (cascade-deleted with their spot on `seed:clear`).
// `spotIndex` refers to position in SEED_SPOTS (and the parallel spotIds
// array built while inserting spots).
type DemoBookingPlan = {
  spotIndex: number;
  daysOffset: number; // negative = past, positive = future, relative to now
  hours: number;
  status: "completed" | "confirmed" | "cancelled";
  refunded?: boolean;
  review?: { rating: number; comment: string };
};

const DEMO_BOOKINGS: DemoBookingPlan[] = [
  // Mostly-completed, spread over the last 30 days — a few carry a review.
  { spotIndex: 1, daysOffset: -28, hours: 2, status: "completed", review: { rating: 5, comment: "Great charger, fast and reliable." } },
  { spotIndex: 2, daysOffset: -24, hours: 3, status: "completed", review: { rating: 5, comment: "Excellent spot, highly recommend." } },
  { spotIndex: 6, daysOffset: -19, hours: 4, status: "completed", review: { rating: 4, comment: "Good value for the price." } },
  { spotIndex: 9, daysOffset: -15, hours: 2, status: "completed", review: { rating: 5, comment: "Fast charging near the Palace, loved it." } },
  { spotIndex: 0, daysOffset: -12, hours: 3, status: "completed" },
  { spotIndex: 4, daysOffset: -8, hours: 5, status: "completed", review: { rating: 3, comment: "Decent, but a bit slow to charge." } },
  { spotIndex: 12, daysOffset: -5, hours: 2, status: "completed" },
  { spotIndex: 13, daysOffset: -2, hours: 6, status: "completed" },
  // Upcoming confirmed — three different spots, so none can collide with
  // each other under the spot's "no overlapping pending/confirmed" rule.
  { spotIndex: 2, daysOffset: 2, hours: 3, status: "confirmed" },
  { spotIndex: 7, daysOffset: 4, hours: 2, status: "confirmed" },
  { spotIndex: 10, daysOffset: 6, hours: 4, status: "confirmed" },
  // Cancelled with a refund.
  { spotIndex: 3, daysOffset: -3, hours: 2, status: "cancelled", refunded: true },
];

function fakeRazorpayId(prefix: string, seed: string): string {
  return `${prefix}_demo${seed.replace(/[^a-z0-9]/gi, "").slice(0, 14)}`;
}

async function seedDemoBookings(driverId: string, spotIds: string[]) {
  let count = 0;
  for (const [i, plan] of DEMO_BOOKINGS.entries()) {
    const spotId = spotIds[plan.spotIndex];
    const seed = SEED_SPOTS[plan.spotIndex];
    if (!spotId || !seed) continue;

    const needsConnector = seed.spotType === "charger" || seed.spotType === "both";
    const vehicleType = seed.vehicleTypes[0];
    const connectorType = needsConnector ? seed.connectorTypes[0] : null;

    const startAt = new Date();
    startAt.setUTCDate(startAt.getUTCDate() + plan.daysOffset);
    startAt.setUTCHours(9, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + plan.hours * 60 * 60 * 1000);

    const price = computeBookingPrice(seed.pricePerHour, plan.hours);
    const isPaid = plan.status === "completed" || plan.status === "confirmed" || plan.refunded;
    const idSeed = `${plan.spotIndex}${plan.daysOffset}${i}`;

    const { data: booking, error } = await supabase
      .from("bookings")
      .insert({
        spot_id: spotId,
        driver_id: driverId,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        hours: plan.hours,
        subtotal: price.subtotal,
        platform_fee: price.platformFee,
        total: price.total,
        host_payout: price.hostPayout,
        status: plan.status,
        vehicle_type: vehicleType,
        connector_type: connectorType,
        razorpay_order_id: isPaid ? fakeRazorpayId("order", idSeed) : null,
        razorpay_payment_id: isPaid ? fakeRazorpayId("pay", idSeed) : null,
        razorpay_refund_id: plan.refunded ? fakeRazorpayId("rfnd", idSeed) : null,
      })
      .select("id")
      .single();

    if (error || !booking) {
      console.error(`  ! Couldn't create demo booking for "${seed.title}": ${error?.message}`);
      continue;
    }

    count += 1;

    if (plan.review && plan.status === "completed") {
      const { error: reviewError } = await supabase.from("reviews").insert({
        booking_id: booking.id,
        spot_id: spotId,
        driver_id: driverId,
        rating: plan.review.rating,
        comment: plan.review.comment,
      });
      if (reviewError) {
        console.error(`  ! Couldn't add a review for "${seed.title}": ${reviewError.message}`);
      }
    }
  }

  console.log(`Seeded ${count}/${DEMO_BOOKINGS.length} demo bookings for the host dashboard.`);
}

async function main() {
  console.log("Looking for a host to own the demo spots...");
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name")
    .order("created_at", { ascending: true })
    .limit(2);

  if (profilesError) throw profilesError;
  if (!profiles || profiles.length === 0) {
    console.error(
      "No users found in profiles. Sign up at least one account in the app first, then re-run `npm run seed`.",
    );
    process.exit(1);
  }

  const host = profiles[0];
  // The demo bookings need a driver distinct from the host — falls back to
  // booking the host's own spots if only one account exists yet.
  const driver = profiles[1] ?? host;
  console.log(`Using host: ${host.full_name ?? host.id}`);
  console.log(
    profiles.length > 1
      ? `Using driver for demo bookings: ${driver.full_name ?? driver.id}\n`
      : "Only one account found — demo bookings will be booked by the host account too.\n",
  );

  let seeded = 0;
  const spotIds: string[] = [];
  for (const seed of SEED_SPOTS) {
    const { data: spot, error } = await supabase
      .from("spots")
      .insert({
        host_id: host.id,
        title: seed.title,
        description: null,
        spot_type: seed.spotType,
        address: `${seed.locality}, ${CITY}`,
        locality: seed.locality,
        city: CITY,
        lat: seed.lat,
        lng: seed.lng,
        connector_types: seed.connectorTypes,
        power_kw: seed.powerKw,
        vehicle_types: seed.vehicleTypes,
        price_per_hour: seed.pricePerHour,
        photos: seed.photos,
        amenities: seed.amenities,
        rules: seed.rules,
        covered: seed.covered,
        slots: seed.slots,
        size_notes: null,
        is_active: true,
        is_demo: true,
      })
      .select("id")
      .single();

    if (error || !spot) {
      console.error(`Failed to insert "${seed.title}": ${error?.message}`);
      spotIds.push("");
      continue;
    }

    const { error: availabilityError } = await supabase
      .from("availability")
      .insert(buildAvailability(spot.id, seed));
    if (availabilityError) {
      console.error(`  ! Couldn't add availability: ${availabilityError.message}`);
    }

    await seedReviews(spot.id, host.id, seed);

    spotIds.push(spot.id);
    seeded += 1;
    console.log(`Seeded: ${seed.title}`);
  }

  await supabase.from("profiles").update({ is_host: true }).eq("id", host.id);

  await seedDemoBookings(driver.id, spotIds);

  console.log(`\nDone — seeded ${seeded}/${SEED_SPOTS.length} demo spots around Mysuru.`);
  console.log("Run `npm run seed:clear` any time to remove just the demo spots.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

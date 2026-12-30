// Provisions the two throwaway accounts the smoke suite logs in as, using
// the service-role key (same pattern as scripts/seed.ts and
// scripts/security-check.ts) — never the app's own signup form, so the
// suite doesn't depend on email confirmation being reachable in CI.
//
// Idempotent: safe to run against a project that already has these
// accounts (e.g. a second local run) — it reuses them instead of failing.
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "../../scripts/env";
import type { Database } from "../../src/types/database";

loadEnvLocal();

export const E2E_TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? "e2e.driver@wattspot.test";
export const E2E_TEST_PASSWORD = process.env.E2E_TEST_PASSWORD ?? "E2E-test-password-1";
export const E2E_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "e2e.admin@wattspot.test";
export const E2E_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "E2E-admin-password-1";

async function ensureUser(
  admin: ReturnType<typeof createClient<Database>>,
  email: string,
  password: string,
): Promise<string> {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (!createError && created.user) return created.user.id;

  // Already exists from a previous run — look it up instead of failing.
  if (createError?.message.toLowerCase().includes("already")) {
    let page = 1;
    for (;;) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      const match = data.users.find((u) => u.email === email);
      if (match) return match.id;
      if (data.users.length < 200) break;
      page++;
    }
  }
  throw createError ?? new Error(`Could not find or create user ${email}`);
}

async function globalSetup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local — the smoke " +
        "suite needs these to provision its throwaway test accounts (see .env.example).",
    );
  }

  const admin = createClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const driverId = await ensureUser(admin, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);
  const adminId = await ensureUser(admin, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);

  // onboarded: true for both — middleware redirects any never-onboarded
  // user to /onboarding first, and the onboarding flow itself isn't one of
  // the flows this suite tests.
  await admin.from("profiles").update({ full_name: "E2E Driver", onboarded: true }).eq("id", driverId);
  await admin
    .from("profiles")
    .update({ full_name: "E2E Admin", is_admin: true, onboarded: true })
    .eq("id", adminId);

  // Every local run shares one IP, so repeated suite runs would otherwise
  // trip the app's own signup/login rate limits against themselves within
  // the same hour — this only clears the limiter's counters (a real
  // request from this machine right now still gets a fresh, fully-enforced
  // window; nothing about the limit itself is weakened). `rate_limits`
  // isn't part of the app's generated Database type (it's only ever
  // touched through the check_rate_limit() SECURITY DEFINER function, never
  // queried directly by app code), so this uses its own untyped client
  // rather than reaching for `any`.
  const untyped = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await untyped.from("rate_limits").delete().neq("key", "");

  // A booking+payment or cancel run that got interrupted mid-suite (a
  // previous failed run, a Ctrl-C) can leave a "pending" hold behind on a
  // random date. Those pending holds still block their slot for new
  // reservations, and since the booking/cancel tests pick a random future
  // date each time, enough of them accumulate across runs to start
  // colliding. Clear out only this driver account's own unpaid holds —
  // never anything confirmed/paid, and never another user's data.
  await admin.from("bookings").delete().eq("driver_id", driverId).eq("status", "pending");
}

export default globalSetup;

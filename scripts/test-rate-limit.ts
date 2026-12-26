// Automated proof that supabase/migrations/0021_rate_limiting.sql's
// check_rate_limit() actually caps repeated calls, and that it resets once
// the window passes. Every endpoint in the app (login, signup, booking,
// payments, feedback, reviews, geocoding, uploads) calls this one function,
// so proving it here proves the primitive they all depend on.
//
// Uses only the public anon key — check_rate_limit is granted to anon
// specifically so pre-login flows (login, signup, password reset) can call
// it without a session. Run this AFTER applying supabase/all.sql.
//
// Usage: npx tsx scripts/test-rate-limit.ts

import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./env";
import type { Database } from "../src/types/database";

loadEnvLocal();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!URL || !ANON_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  process.exit(1);
}

const supabase = createClient<Database>(URL, ANON_KEY);

let passCount = 0;
let failCount = 0;

function pass(label: string, detail?: string) {
  passCount++;
  console.log(`  PASS  ${label}${detail ? ` — ${detail}` : ""}`);
}
function fail(label: string, detail?: string) {
  failCount++;
  console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
}

async function hit(key: string, limit: number, windowSeconds: number): Promise<boolean | null> {
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_limit: limit,
  });
  if (error) {
    console.error("  RPC error:", error.message);
    return null;
  }
  return data;
}

async function main() {
  console.log("Rate limit proof — supabase/migrations/0021_rate_limiting.sql\n");

  const key = `test:${crypto.randomUUID()}`;
  const limit = 3;
  // Wide enough that 5 sequential network round-trips can't accidentally
  // spill into a second window and make a later call look "allowed" again.
  const windowSeconds = 20;

  const results: (boolean | null)[] = [];
  for (let i = 0; i < 5; i++) {
    results.push(await hit(key, limit, windowSeconds));
  }

  const allowedCount = results.filter((r) => r === true).length;
  const deniedCount = results.filter((r) => r === false).length;

  if (allowedCount === limit && deniedCount === 2) {
    pass(
      "Caps at the configured limit",
      `${limit} requests allowed, then denied (got ${JSON.stringify(results)})`,
    );
  } else {
    fail("Caps at the configured limit", `expected 3 allowed + 2 denied, got ${JSON.stringify(results)}`);
  }

  console.log(`  Waiting ${windowSeconds + 1}s for the window to roll over...`);
  await new Promise((resolve) => setTimeout(resolve, (windowSeconds + 1) * 1000));

  const afterWindow = await hit(key, limit, windowSeconds);
  if (afterWindow === true) {
    pass("Resets once the window passes");
  } else {
    fail("Resets once the window passes", `expected true, got ${afterWindow}`);
  }

  const otherKey = `test:${crypto.randomUUID()}`;
  const independent = await hit(otherKey, limit, windowSeconds);
  if (independent === true) {
    pass("A different key has its own independent counter");
  } else {
    fail("A different key has its own independent counter", `expected true, got ${independent}`);
  }

  console.log(`\n${passCount} passed, ${failCount} failed.`);
  process.exit(failCount > 0 ? 1 : 0);
}

main();

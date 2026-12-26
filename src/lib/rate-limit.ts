import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type RateLimitResult = { ok: boolean; message: string };

export function rateLimitMessage(retryHint = "a little while"): string {
  return `You're doing that too often — please try again in ${retryHint}.`;
}

/**
 * Fixed-window counter backed by the `rate_limits` table / `check_rate_limit`
 * function (see supabase/migrations/0021_rate_limiting.sql). Fails open (lets
 * the request through) if the limiter itself errors, so a Postgres hiccup
 * never takes down login/booking/etc — this is abuse protection, not a
 * correctness boundary.
 */
export async function checkRateLimit(
  supabase: SupabaseClient<Database>,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_limit: limit,
  });
  if (error) return true;
  return data === true;
}

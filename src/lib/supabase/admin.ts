// SERVER-ONLY. Uses the Supabase service-role key, which bypasses RLS
// entirely. Only import this from route handlers / server actions for the
// specific privileged writes that must not be driver/host-controlled
// (payment confirmation, refunds, cancellation). Never import it from a
// "use client" file or expose its output to the browser.
import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — the admin client needs both " +
        "(see .env.example).",
    );
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

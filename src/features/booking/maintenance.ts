import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Expires stale unpaid holds and completes past bookings. Cheap (two
// security-definer RPCs) and safe to call before any booking read/write —
// this is the "on-read expiry check" half of the maintenance story; the
// other half is the /api/bookings/maintenance route for scheduled cleanup.
export async function runBookingMaintenance(supabase: SupabaseClient<Database>): Promise<void> {
  await Promise.all([supabase.rpc("expire_pending_bookings"), supabase.rpc("complete_past_bookings")]);
}

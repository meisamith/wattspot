import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./env";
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

async function main() {
  const { data: demoSpots, error } = await supabase.from("spots").select("id").eq("is_demo", true);
  if (error) throw error;

  if (!demoSpots || demoSpots.length === 0) {
    console.log("No demo spots found — nothing to clear.");
    return;
  }

  const ids = demoSpots.map((s) => s.id);
  const { error: deleteError } = await supabase.from("spots").delete().in("id", ids);
  if (deleteError) throw deleteError;

  console.log(
    `Removed ${ids.length} demo spot(s). Their availability, bookings and reviews were removed ` +
      "with them (cascade delete) — real host listings were left untouched.",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

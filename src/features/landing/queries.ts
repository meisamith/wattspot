import { createClient } from "@/lib/supabase/server";
import type { SpotRow } from "@/types/database";

export async function getFeaturedSpots(limit = 4): Promise<SpotRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("spots")
    .select("*")
    .eq("is_active", true)
    .order("avg_rating", { ascending: false })
    .order("review_count", { ascending: false })
    .limit(limit);

  return data ?? [];
}

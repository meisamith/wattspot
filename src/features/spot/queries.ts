import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { AvailabilityRow, PublicProfileRow, ReviewRow, SpotRow } from "@/types/database";

// Cached per-request so generateMetadata and the page body share one query.
export const getActiveSpot = cache(async (id: string): Promise<SpotRow | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("spots")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();
  return data;
});

export async function getSpotAvailability(spotId: string): Promise<AvailabilityRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("availability")
    .select("*")
    .eq("spot_id", spotId)
    .order("day_of_week", { ascending: true });
  return data ?? [];
}

export async function getHostProfile(hostId: string): Promise<PublicProfileRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("public_profiles").select("*").eq("id", hostId).maybeSingle();
  return data;
}

export type ReviewWithAuthor = ReviewRow & { author: PublicProfileRow | null };

export async function getSpotReviews(spotId: string): Promise<ReviewWithAuthor[]> {
  const supabase = await createClient();
  const { data: reviews } = await supabase
    .from("reviews")
    .select("*")
    .eq("spot_id", spotId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!reviews || reviews.length === 0) return [];

  const driverIds = Array.from(new Set(reviews.map((r) => r.driver_id)));
  const { data: authors } = await supabase
    .from("public_profiles")
    .select("*")
    .in("id", driverIds);

  const authorMap = new Map((authors ?? []).map((a) => [a.id, a]));
  return reviews.map((r) => ({ ...r, author: authorMap.get(r.driver_id) ?? null }));
}

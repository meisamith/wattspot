import { createClient } from "@/lib/supabase/client";

/** 25th–75th percentile of active listings' prices in a city — a real,
 * current range rather than a static rule of thumb. Null when there aren't
 * enough nearby listings to make the range meaningful. */
export async function fetchNearbyPriceRange(city: string): Promise<{ min: number; max: number } | null> {
  if (!city.trim()) return null;
  const supabase = createClient();
  const { data } = await supabase
    .from("spots")
    .select("price_per_hour")
    .eq("city", city)
    .eq("is_active", true)
    .limit(200);

  if (!data || data.length < 3) return null;

  const prices = data.map((s) => s.price_per_hour).sort((a, b) => a - b);
  const p25 = prices[Math.floor(prices.length * 0.25)];
  const p75 = prices[Math.min(prices.length - 1, Math.floor(prices.length * 0.75))];
  return { min: Math.round(p25), max: Math.round(p75) };
}

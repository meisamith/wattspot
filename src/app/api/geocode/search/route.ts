import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { fetchFromNominatim } from "@/lib/nominatim-proxy";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 200);
  if (q.length < 3) return NextResponse.json([]);

  const supabase = await createClient();
  const ip = getClientIp(request.headers);
  if (!(await checkRateLimit(supabase, `geocode:${ip}`, 30, 60))) {
    return NextResponse.json({ error: "Too many searches — please slow down." }, { status: 429 });
  }

  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    countrycodes: "in",
    limit: "6",
  });

  try {
    const data = await fetchFromNominatim(`/search?${params.toString()}`);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Address search failed. Please try again." }, { status: 502 });
  }
}

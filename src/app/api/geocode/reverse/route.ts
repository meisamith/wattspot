import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { fetchFromNominatim } from "@/lib/nominatim-proxy";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
  }

  const supabase = await createClient();
  const ip = getClientIp(request.headers);
  if (!(await checkRateLimit(supabase, `geocode:${ip}`, 30, 60))) {
    return NextResponse.json({ error: "Too many requests — please slow down." }, { status: 429 });
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: "jsonv2",
    addressdetails: "1",
  });

  try {
    const data = await fetchFromNominatim(`/reverse?${params.toString()}`);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Address lookup failed." }, { status: 502 });
  }
}

import { ImageResponse } from "next/og";
import { getActiveSpot } from "@/features/spot/queries";
import { ZAP_PATH } from "@/lib/bolt-mark";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "WattSpot listing preview";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const spot = await getActiveSpot(id);

  const title = spot?.title ?? "WattSpot";
  const subtitle = spot
    ? [spot.locality, spot.city].filter(Boolean).join(", ")
    : "Parking & EV charging, shared by your neighbours";
  const price = spot ? `₹${spot.price_per_hour}/hr` : null;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0F172A 0%, #14532D 100%)",
          padding: 64,
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "#047857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width={28} height={28} viewBox="0 0 24 24" fill="none">
              <path d={ZAP_PATH} fill="#A3E635" />
            </svg>
          </div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>WattSpot</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
          <div style={{ fontSize: 28, opacity: 0.85 }}>{subtitle}</div>
          {price ? <div style={{ fontSize: 34, fontWeight: 600, color: "#4ADE80" }}>{price}</div> : null}
        </div>
      </div>
    ),
    { ...size },
  );
}

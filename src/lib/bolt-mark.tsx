// Shared bolt-mark JSX for Satori-rendered icons (apple-icon, manifest PNG
// icons, OG image) — same shape as lucide's "zap" path used by the real
// <Logo> component, so every generated image matches the in-app wordmark.
export const ZAP_PATH =
  "M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z";

export function BoltMark({ size, radius }: { size: number; radius: number }) {
  const iconSize = size * 0.5;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: "#047857",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
        <path d={ZAP_PATH} fill="#A3E635" />
      </svg>
    </div>
  );
}

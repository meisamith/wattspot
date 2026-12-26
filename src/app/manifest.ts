import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WattSpot — EV charging & parking, shared",
    short_name: "WattSpot",
    description:
      "Find and book idle parking spots and EV chargers near you in Mysuru and Bengaluru, or list your own and earn.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#047857",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}

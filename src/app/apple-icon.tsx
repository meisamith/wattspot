import { ImageResponse } from "next/og";
import { BoltMark } from "@/lib/bolt-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<BoltMark size={180} radius={40} />, size);
}

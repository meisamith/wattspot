import { ImageResponse } from "next/og";
import { BoltMark } from "@/lib/bolt-mark";

export async function GET() {
  return new ImageResponse(<BoltMark size={192} radius={40} />, { width: 192, height: 192 });
}

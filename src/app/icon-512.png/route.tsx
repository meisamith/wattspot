import { ImageResponse } from "next/og";
import { BoltMark } from "@/lib/bolt-mark";

export async function GET() {
  return new ImageResponse(<BoltMark size={512} radius={104} />, { width: 512, height: 512 });
}

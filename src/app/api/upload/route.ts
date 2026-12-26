import { NextResponse } from "next/server";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { isTrustedOrigin } from "@/lib/verify-origin";

// Every image upload in the app (spot photos, avatars) goes through here —
// never straight from the browser to Supabase Storage. A direct-to-storage
// upload would mean the browser's reported file.type and file.name are the
// only "checks," both trivially spoofable from devtools. Here:
//   1. The real file type is read from its own bytes (magic numbers), not
//      the client's Content-Type or filename extension.
//   2. Every image is decoded and re-encoded with sharp — this both
//      guarantees the bytes really are a decodable raster image (a
//      polyglot/non-image file fails to decode and is rejected) and
//      strips all metadata (EXIF GPS tags, any trailing/hidden payload a
//      malformed-but-decodable file might carry).
//   3. The stored filename is always a fresh random UUID — never the
//      client's filename — written into the uploader's own storage folder
//      (storage RLS policies still enforce that independently).

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const BUCKETS = {
  "spot-photo": { bucket: "spot-photos", maxDimension: 1600, quality: 82 },
  avatar: { bucket: "avatars", maxDimension: 512, quality: 82 },
} as const;
type Kind = keyof typeof BUCKETS;

function detectImageType(buf: Buffer): "jpeg" | "png" | "webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json({ error: "Request rejected." }, { status: 403 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Log in again to continue." }, { status: 401 });
  }

  if (!(await checkRateLimit(supabase, `upload:${user.id}`, 30, 600))) {
    return NextResponse.json(
      { error: "You're uploading too fast — please wait a bit and try again." },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = formData.get("file");
  const kindRaw = formData.get("kind");
  const kind = typeof kindRaw === "string" && kindRaw in BUCKETS ? (kindRaw as Kind) : null;

  if (!(file instanceof File) || !kind) {
    return NextResponse.json({ error: "Missing file or upload type." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Images must be under 5 MB." }, { status: 413 });
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  if (inputBuffer.length > MAX_BYTES) {
    return NextResponse.json({ error: "Images must be under 5 MB." }, { status: 413 });
  }

  const realType = detectImageType(inputBuffer);
  if (!realType) {
    return NextResponse.json(
      { error: "That doesn't look like a JPEG, PNG or WebP image." },
      { status: 415 },
    );
  }

  const { bucket, maxDimension, quality } = BUCKETS[kind];

  let outputBuffer: Buffer;
  try {
    outputBuffer = await sharp(inputBuffer)
      .rotate() // apply EXIF orientation before it gets stripped below
      .resize({ width: maxDimension, height: maxDimension, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
  } catch {
    return NextResponse.json(
      { error: "Couldn't process that image — try a different file." },
      { status: 422 },
    );
  }

  const path = `${user.id}/${randomUUID()}.jpg`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, outputBuffer, {
    contentType: "image/jpeg",
    upsert: false,
    cacheControl: "3600",
  });

  if (uploadError) {
    return NextResponse.json({ error: "Couldn't save that image. Please try again." }, { status: 500 });
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);

  return NextResponse.json({ url: data.publicUrl, path });
}

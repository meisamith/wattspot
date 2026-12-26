// Thin client for POST /api/upload — the only way any image gets into
// Supabase Storage. See that route for why this never uploads straight
// from the browser to Storage (magic-number check + server-side re-encode
// + random filename all happen there, not here).
export async function uploadImage(
  file: File,
  kind: "spot-photo" | "avatar",
): Promise<{ url: string; path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);

  const res = await fetch("/api/upload", { method: "POST", body: formData });
  const data = await res.json().catch(() => ({ error: "Couldn't upload that image." }));

  if (!res.ok) {
    throw new Error(data.error ?? "Couldn't upload that image.");
  }
  return data as { url: string; path: string };
}

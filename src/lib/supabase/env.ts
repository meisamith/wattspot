let loggedOnce = false;

function parseHostname(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isDev = process.env.NODE_ENV !== "production";
  const hostname = parseHostname(url);

  if (isDev && !loggedOnce) {
    loggedOnce = true;
    // Deliberately logs the hostname only, never the URL path or the anon
    // key, so this is safe to leave on even if a teammate pastes the output.
    console.info(
      `[supabase] NEXT_PUBLIC_SUPABASE_URL is ${url ? "set" : "NOT set"}` +
        (hostname ? ` — hostname: ${hostname}` : ""),
    );
  }

  const looksLikePlaceholder = !hostname || hostname.toLowerCase().includes("placeholder");

  if (isDev && (!url || !anonKey || looksLikePlaceholder)) {
    throw new Error(
      "Supabase isn't configured yet.\n\n" +
        "Open .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your " +
        "real project's values — find them in the Supabase dashboard under Project Settings → API.\n" +
        `Current NEXT_PUBLIC_SUPABASE_URL hostname: ${hostname ?? "(missing or invalid)"}.`,
    );
  }

  return { url: url ?? "", anonKey: anonKey ?? "" };
}

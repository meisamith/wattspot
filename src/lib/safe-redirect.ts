// Every `?next=` we read back (login, signup, the OAuth callback) came from
// a URL a user can edit freely, so it must never be trusted as a redirect
// target as-is — `next=https://phish.example` or the protocol-relative
// `next=//phish.example` trick would otherwise turn our own login page into
// an open redirector. Only a same-origin, single-leading-slash path is ever
// allowed; anything else falls back to a safe default.
export function sanitizeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;

  let decoded: string;
  try {
    decoded = decodeURIComponent(next);
  } catch {
    return fallback;
  }

  // Must start with exactly one "/" — rejects absolute URLs (no leading
  // slash), protocol-relative URLs ("//evil.com"), and backslash tricks
  // browsers sometimes normalize to "//" ("/\evil.com").
  if (!/^\/(?!\/|\\)/.test(decoded)) return fallback;

  return next;
}

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { buildCsp } from "@/lib/csp";

export async function middleware(request: NextRequest) {
  // A fresh nonce per request, threaded through request headers so Next.js
  // picks it up and stamps it on every script tag it renders for this
  // request (the webpack runtime, the inline RSC flight-data scripts) —
  // that's what lets script-src omit 'unsafe-inline' without breaking App
  // Router's own required inline bootstrap scripts.
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const csp = buildCsp(nonce);
  request.headers.set("x-nonce", nonce);

  const response = await updateSession(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

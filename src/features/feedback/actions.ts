"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { safeDbErrorMessage } from "@/lib/safe-error";
import { feedbackSchema, type FeedbackInput } from "./schemas";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

export async function createFeedbackAction(input: FeedbackInput): Promise<ActionResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  // Honeypot — a hidden field no real visitor fills in. Report success so a
  // bot's script doesn't learn anything, but skip the insert entirely.
  if (parsed.data.website) {
    return { ok: true, data: undefined };
  }

  const supabase = await createClient();
  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(supabase, `feedback:${ip}`, 5, 3600))) {
    return fail(rateLimitMessage("an hour"));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("feedback").insert({
    user_id: user?.id ?? null,
    rating: parsed.data.rating,
    category: parsed.data.category,
    message: parsed.data.message,
    email: parsed.data.email || null,
    page: parsed.data.page || null,
  });

  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

export async function dismissPostBookingFeedbackPromptAction(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("profiles").update({ post_booking_feedback_seen: true }).eq("id", user.id);
}

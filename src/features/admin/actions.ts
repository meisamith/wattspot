"use server";

import { createClient } from "@/lib/supabase/server";
import { safeDbErrorMessage } from "@/lib/safe-error";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, isAdmin: false as const };

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  return { supabase, isAdmin: profile?.is_admin ?? false };
}

export async function adminToggleSpotActiveAction(
  spotId: string,
  isActive: boolean,
): Promise<ActionResult> {
  const { supabase, isAdmin } = await requireAdmin();
  if (!isAdmin) return fail("You don't have permission to do that.");

  const { data, error } = await supabase
    .from("spots")
    .update({ is_active: isActive })
    .eq("id", spotId)
    .select("id");

  if (error) return fail(safeDbErrorMessage(error));
  if (!data || data.length === 0) {
    return fail("Couldn't update that listing — the admin database policy may not be set up yet.");
  }
  return { ok: true, data: undefined };
}

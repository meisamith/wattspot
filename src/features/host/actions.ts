"use server";

import { createClient } from "@/lib/supabase/server";
import { safeDbErrorMessage } from "@/lib/safe-error";
import { wizardSchema } from "@/features/host/schemas";
import { hoursToWindows } from "@/features/host/availability-grid";
import type { WizardFormValues } from "@/features/host/types";
import type { SpotRow } from "@/types/database";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

function toSpotRow(values: WizardFormValues) {
  const address = values.locality ? `${values.locality}, ${values.city}` : values.city;

  return {
    title: values.title,
    description: null,
    spot_type: values.category,
    address,
    locality: values.locality || null,
    city: values.city,
    lat: values.lat as number,
    lng: values.lng as number,
    connector_types: values.connectorTypes,
    power_kw: values.powerKw,
    vehicle_types: values.vehicleTypes,
    price_per_hour: values.pricePerHour as number,
    photos: values.photos.map((p) => p.url),
    amenities: values.amenities,
    rules: values.rules || null,
    covered: values.covered,
    slots: values.slots,
    size_notes: values.sizeNotes || null,
    arrival_notes: values.arrivalNotes || null,
  } satisfies Partial<SpotRow>;
}

async function replaceAvailability(
  supabase: Awaited<ReturnType<typeof createClient>>,
  spotId: string,
  values: WizardFormValues,
) {
  const { error: deleteError } = await supabase
    .from("availability")
    .delete()
    .eq("spot_id", spotId);
  if (deleteError) return deleteError;

  const rows = hoursToWindows(values.availableHours).map((w) => ({ ...w, spot_id: spotId }));

  if (rows.length === 0) return null;

  const { error: insertError } = await supabase.from("availability").insert(rows);
  return insertError;
}

export async function createSpotAction(
  values: WizardFormValues,
): Promise<ActionResult<{ id: string }>> {
  const parsed = wizardSchema.safeParse(values);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to publish your spot.");

  const { data: spot, error: insertError } = await supabase
    .from("spots")
    .insert({ ...toSpotRow(parsed.data), host_id: user.id })
    .select("id")
    .single();

  if (insertError || !spot) {
    return fail(safeDbErrorMessage(insertError, "Couldn't publish your spot. Please try again."));
  }

  const availabilityError = await replaceAvailability(supabase, spot.id, parsed.data);
  if (availabilityError) {
    return fail(safeDbErrorMessage(availabilityError, "Couldn't save your availability. Please try again."));
  }

  await supabase.from("profiles").update({ is_host: true }).eq("id", user.id);

  return { ok: true, data: { id: spot.id } };
}

export async function updateSpotAction(
  spotId: string,
  values: WizardFormValues,
): Promise<ActionResult<{ id: string }>> {
  const parsed = wizardSchema.safeParse(values);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to save changes.");

  const { data: spot, error: updateError } = await supabase
    .from("spots")
    .update(toSpotRow(parsed.data))
    .eq("id", spotId)
    .eq("host_id", user.id)
    .select("id")
    .single();

  if (updateError || !spot) {
    return fail(safeDbErrorMessage(updateError, "Couldn't save your changes. Please try again."));
  }

  const availabilityError = await replaceAvailability(supabase, spot.id, parsed.data);
  if (availabilityError) {
    return fail(safeDbErrorMessage(availabilityError, "Couldn't save your availability. Please try again."));
  }

  return { ok: true, data: { id: spot.id } };
}

export async function becomeHostAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { error } = await supabase.from("profiles").update({ is_host: true }).eq("id", user.id);
  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

export async function updateMonthlyGoalAction(goalRupees: number | null): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");
  if (goalRupees !== null && goalRupees <= 0) return fail("Enter a goal greater than ₹0.");

  const { error } = await supabase
    .from("profiles")
    .update({ monthly_earnings_goal: goalRupees })
    .eq("id", user.id);

  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

export async function toggleSpotActiveAction(
  spotId: string,
  isActive: boolean,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { data, error } = await supabase
    .from("spots")
    .update({ is_active: isActive })
    .eq("id", spotId)
    .eq("host_id", user.id)
    .select("id");

  if (error) return fail(safeDbErrorMessage(error));
  if (!data || data.length === 0) return fail("Couldn't find that listing.");
  return { ok: true, data: undefined };
}

export async function deleteSpotAction(spotId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Log in again to continue.");

  const { count } = await supabase
    .from("bookings")
    .select("*", { count: "exact", head: true })
    .eq("spot_id", spotId)
    .in("status", ["pending", "confirmed"])
    .gte("end_at", new Date().toISOString());

  if (count && count > 0) {
    return fail(
      `This listing has ${count} upcoming booking${count > 1 ? "s" : ""}. Cancel or wait for ${count > 1 ? "them" : "it"} to finish before deleting.`,
    );
  }

  const { data, error } = await supabase
    .from("spots")
    .delete()
    .eq("id", spotId)
    .eq("host_id", user.id)
    .select("id");

  if (error) return fail(safeDbErrorMessage(error));
  if (!data || data.length === 0) return fail("Couldn't find that listing.");
  return { ok: true, data: undefined };
}

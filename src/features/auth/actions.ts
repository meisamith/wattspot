"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";
import { findVehicle } from "@/lib/vehicles";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { safeDbErrorMessage } from "@/lib/safe-error";
import {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  onboardingSchema,
  profileSchema,
  vehicleModelSchema,
  type SignupInput,
  type LoginInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type OnboardingInput,
  type ProfileInput,
  type VehicleModelInput,
} from "./schemas";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

export async function signUpAction(
  input: SignupInput,
): Promise<ActionResult<{ needsEmailConfirmation: boolean }>> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(supabase, `signup:${ip}`, 5, 3600))) {
    return fail(rateLimitMessage("an hour"));
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/onboarding`,
    },
  });

  if (error) return fail(error.message);

  return { ok: true, data: { needsEmailConfirmation: !data.session } };
}

export async function signInAction(input: LoginInput): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(supabase, `login:${ip}`, 15, 300))) {
    return fail(rateLimitMessage("a few minutes"));
  }

  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.message.toLowerCase().includes("invalid login credentials")) {
      return fail("Incorrect email or password.");
    }
    return fail(error.message);
  }

  return { ok: true, data: undefined };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function forgotPasswordAction(
  input: ForgotPasswordInput,
): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
  }

  const supabase = await createClient();
  const ip = getClientIp(await headers());
  if (!(await checkRateLimit(supabase, `pwreset:${ip}`, 5, 3600))) {
    return fail(rateLimitMessage("an hour"));
  }

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });

  if (error) return fail(error.message);
  return { ok: true, data: undefined };
}

export async function resetPasswordAction(
  input: ResetPasswordInput,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) return fail(error.message);
  return { ok: true, data: undefined };
}

export async function completeOnboardingAction(
  input: OnboardingInput,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return fail("Pick an option to continue.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Your session expired — log in again to continue.");

  const isHost = parsed.data.role === "host" || parsed.data.role === "both";
  const isDriver = parsed.data.role === "driver" || parsed.data.role === "both";
  const vehicle = findVehicle(parsed.data.vehicleModel);

  const { error } = await supabase
    .from("profiles")
    .update({
      is_host: isHost,
      is_driver: isDriver,
      onboarded: true,
      default_vehicle_model: vehicle?.id ?? null,
      default_vehicle_type: vehicle?.category ?? null,
      default_connector_type: vehicle?.connector ?? null,
    })
    .eq("id", user.id);

  if (error) return fail(safeDbErrorMessage(error));

  return { ok: true, data: { redirectTo: isHost ? "/host/new" : "/explore" } };
}

export async function updateVehicleAction(input: VehicleModelInput): Promise<ActionResult> {
  const parsed = vehicleModelSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pick a vehicle to continue.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Your session expired — log in again to continue.");

  const vehicle = findVehicle(parsed.data.vehicleModel);
  if (!vehicle) return fail("That doesn't look like a vehicle we know — try searching again.");

  const { error } = await supabase
    .from("profiles")
    .update({
      default_vehicle_model: vehicle.id,
      default_vehicle_type: vehicle.category,
      default_connector_type: vehicle.connector,
    })
    .eq("id", user.id);

  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

export async function updateProfileAction(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Your session expired — log in again to continue.");

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    })
    .eq("id", user.id);

  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

export async function updateAvatarAction(avatarUrl: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Your session expired — log in again to continue.");

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id);

  if (error) return fail(safeDbErrorMessage(error));
  return { ok: true, data: undefined };
}

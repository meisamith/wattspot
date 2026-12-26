import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/features/auth/onboarding-form";
import { Container } from "@/components/shared/container";
import { sanitizeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = {
  title: "Welcome",
  description: "A couple of quick questions to set up your WattSpot account.",
  robots: { index: false },
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded, full_name")
    .eq("id", user.id)
    .single();

  const safeNext = sanitizeNextPath(next, "/explore");

  if (profile?.onboarded) {
    redirect(safeNext);
  }

  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  return (
    <Container className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center py-12">
      <OnboardingForm firstName={firstName} next={next ? safeNext : undefined} />
    </Container>
  );
}

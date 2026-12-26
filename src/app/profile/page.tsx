import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/features/auth/profile-form";
import { PageHeader } from "@/components/shared/page-header";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = {
  title: "Your profile",
  description: "Update your name, phone and photo on WattSpot.",
  robots: { index: false },
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/profile");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, avatar_url, default_vehicle_model")
    .eq("id", user.id)
    .single();

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <PageHeader title="Your profile" description="Update your name, phone and photo." />
      <div className="mt-8">
        <ProfileForm
          email={user.email ?? ""}
          fullName={profile?.full_name ?? ""}
          phone={profile?.phone ?? ""}
          avatarUrl={profile?.avatar_url ?? null}
          vehicleModel={profile?.default_vehicle_model ?? null}
        />
      </div>
    </Container>
  );
}

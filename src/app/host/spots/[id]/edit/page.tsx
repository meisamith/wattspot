import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/shared/container";
import { BackLink } from "@/components/shared/back-link";
import { HostWizard } from "@/features/host/host-wizard";
import { spotToWizardValues } from "@/features/host/map-spot";

export const metadata: Metadata = {
  title: "Edit your spot",
  description: "Update your listing's details, price and availability.",
  robots: { index: false },
};

export default async function EditSpotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/host/spots/${id}/edit`);

  const { data: spot } = await supabase.from("spots").select("*").eq("id", id).single();
  if (!spot || spot.host_id !== user.id) notFound();

  const { data: availability } = await supabase
    .from("availability")
    .select("*")
    .eq("spot_id", id);

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <BackLink href="/host/spots" label="Back to my spots" className="mb-4" />
      <HostWizard
        mode="edit"
        spotId={spot.id}
        initialValues={spotToWizardValues(spot, availability ?? [])}
      />
    </Container>
  );
}

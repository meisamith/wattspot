import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HostWizard } from "@/features/host/host-wizard";
import { Container } from "@/components/shared/container";
import { BackLink } from "@/components/shared/back-link";

export const metadata: Metadata = {
  title: "List your spot",
  description: "List your parking spot or EV charger on WattSpot in a few minutes.",
  robots: { index: false },
};

export default async function NewSpotPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/host/new");

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <BackLink href="/host" label="Back to host dashboard" className="mb-4" />
      <HostWizard mode="create" />
    </Container>
  );
}

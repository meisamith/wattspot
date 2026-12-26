import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BatteryCharging } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { Button } from "@/components/ui/button";
import { SpotCard } from "@/features/host/spot-card";

export const metadata: Metadata = {
  title: "My spots",
  description: "Manage the parking spots and chargers you've listed on WattSpot.",
  robots: { index: false },
};

export default async function MySpotsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/host/spots");

  const { data: spots } = await supabase
    .from("spots")
    .select("*")
    .eq("host_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <Container className="max-w-5xl py-8 sm:py-12">
      <PageHeader
        title="My spots"
        description="Manage the parking spots and chargers you've listed."
        action={
          <Button asChild>
            <Link href="/host/new">List a new spot</Link>
          </Button>
        }
      />

      <div className="mt-8">
        {!spots || spots.length === 0 ? (
          <EmptyState
            icon={BatteryCharging}
            title="You haven't listed a spot yet"
            description="List your parking spot or EV charger and start earning in minutes."
            action={
              <Button asChild>
                <Link href="/host/new">List your first spot</Link>
              </Button>
            }
          />
        ) : (
          <FadeInStagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {spots.map((spot) => (
              <FadeInItem key={spot.id}>
                <SpotCard spot={spot} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </div>
    </Container>
  );
}

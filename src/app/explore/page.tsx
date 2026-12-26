import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ExploreView } from "@/features/explore/explore-view";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { findVehicle, isKnownEv } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Explore spots",
  description: "Find parking spots and EV chargers near you in Mysuru and Bengaluru.",
};

export default async function ExplorePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let savedVehicle = null;
  let savedConnector = null;
  let viewerVehicleModel: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("default_vehicle_type, default_connector_type, default_vehicle_model")
      .eq("id", user.id)
      .single();
    savedVehicle = profile?.default_vehicle_type ?? null;
    savedConnector = profile?.default_connector_type ?? null;
    viewerVehicleModel = profile?.default_vehicle_model ?? null;
  }
  const viewerVehicle = findVehicle(viewerVehicleModel);

  return (
    <Suspense
      fallback={
        <div className="p-6">
          <LoadingSkeleton count={6} />
        </div>
      }
    >
      <ExploreView
        savedVehicle={savedVehicle}
        savedConnector={savedConnector}
        viewerVehicle={isKnownEv(viewerVehicle) ? viewerVehicle : null}
      />
    </Suspense>
  );
}

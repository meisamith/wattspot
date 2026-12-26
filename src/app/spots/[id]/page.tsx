import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Container } from "@/components/shared/container";
import { BackLink } from "@/components/shared/back-link";
import { createClient } from "@/lib/supabase/server";
import {
  getActiveSpot,
  getHostProfile,
  getSpotAvailability,
  getSpotReviews,
} from "@/features/spot/queries";
import { getUpcomingBookingsForSpot } from "@/features/booking/queries";
import { BookingWidget } from "@/features/booking/booking-widget";
import { SpotGallery } from "@/features/spot/gallery";
import { SpotSpecsSection } from "@/features/spot/specs-section";
import { SpotAmenitiesList } from "@/features/spot/amenities-list";
import { SpotAvailabilityTable } from "@/features/spot/availability-table";
import { SpotReviewsSection } from "@/features/spot/reviews-section";
import { SpotHostCard } from "@/features/spot/host-card";
import { SpotWhatYouGet } from "@/features/spot/what-you-get";
import { SpotShareButton } from "@/features/spot/share-button";
import { ReportListingLink } from "@/features/spot/report-link";
import { VehicleFitBanner } from "@/features/spot/vehicle-fit-banner";
import SpotMiniMap from "@/features/spot/mini-map-loader";
import { findVehicle, isKnownEv } from "@/lib/vehicles";
import type { SpotType } from "@/types/database";

const TYPE_LABEL: Record<SpotType, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const spot = await getActiveSpot(id);
  if (!spot) return { title: "Spot not found" };

  const place = [spot.locality, spot.city].filter(Boolean).join(", ");
  const description = `${TYPE_LABEL[spot.spot_type]} in ${place} — ₹${spot.price_per_hour}/hr. Book by the hour on WattSpot.`;

  return {
    title: spot.title,
    description,
    openGraph: { title: spot.title, description },
  };
}

export default async function SpotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const spot = await getActiveSpot(id);
  if (!spot) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [availability, reviews, host, bookedRanges, viewerProfile] = await Promise.all([
    getSpotAvailability(spot.id),
    getSpotReviews(spot.id),
    getHostProfile(spot.host_id),
    getUpcomingBookingsForSpot(spot.id),
    user
      ? supabase.from("profiles").select("default_vehicle_model").eq("id", user.id).single()
      : Promise.resolve(null),
  ]);

  const viewerVehicle = findVehicle(viewerProfile?.data?.default_vehicle_model);
  const place = [spot.locality, spot.city].filter(Boolean).join(", ");

  return (
    <Container className="max-w-5xl space-y-8 py-6 sm:py-8">
      <BackLink href="/explore" label="Back to Explore" />
      <SpotGallery photos={spot.photos} category={spot.spot_type} title={spot.title} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{TYPE_LABEL[spot.spot_type]}</Badge>
            {spot.review_count > 0 ? (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
                {spot.avg_rating.toFixed(1)} ({spot.review_count})
              </span>
            ) : null}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {spot.title}
          </h1>
          <p className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {place}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <SpotShareButton title={spot.title} />
        </div>
      </div>

      {isKnownEv(viewerVehicle) ? <VehicleFitBanner vehicle={viewerVehicle} spot={spot} /> : null}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="order-2 min-w-0 space-y-8 lg:order-1 lg:col-span-2">
          <SpotHostCard host={host} spot={spot} />
          <Separator />
          <SpotWhatYouGet spot={spot} />
          <SpotSpecsSection spot={spot} />
          <Separator />
          <SpotAmenitiesList amenities={spot.amenities} />
          {spot.rules ? (
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">House rules</h2>
              <p className="whitespace-pre-line text-sm text-muted-foreground">{spot.rules}</p>
            </div>
          ) : null}
          <Separator />
          <SpotAvailabilityTable availability={availability} />
          <Separator />
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Location</h2>
            <p className="text-sm text-muted-foreground">
              Exact address shared after booking confirmation. This shows the approximate area.
            </p>
            <SpotMiniMap lat={spot.lat} lng={spot.lng} />
          </div>
          <Separator />
          <SpotReviewsSection
            avgRating={spot.avg_rating}
            reviewCount={spot.review_count}
            reviews={reviews}
          />
          <ReportListingLink />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <div className="lg:sticky lg:top-20">
            <BookingWidget
              spot={spot}
              availability={availability}
              bookedRanges={bookedRanges}
              currentUserId={user?.id ?? null}
              viewerVehicle={isKnownEv(viewerVehicle) ? viewerVehicle : null}
            />
          </div>
        </div>
      </div>
    </Container>
  );
}

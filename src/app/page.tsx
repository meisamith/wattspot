import { Suspense } from "react";
import Link from "next/link";
import { Container } from "@/components/shared/container";
import { Separator } from "@/components/ui/separator";
import { FeaturedSpotCardSkeleton } from "@/components/shared/skeletons";
import { HeroSearch } from "@/features/landing/hero-search";
import { TrustStrip } from "@/features/landing/trust-strip";
import { HowItWorks } from "@/features/landing/how-it-works";
import { FeaturedSpots } from "@/features/landing/featured-spots";
import { EarningsEstimator } from "@/features/landing/earnings-estimator";
import { LandingFaq } from "@/features/landing/faq";
import { getFeaturedSpots } from "@/features/landing/queries";
import { getDriverBookings } from "@/features/booking/queries";
import { TripCard } from "@/features/booking/trip-card";
import { getExtendEligibility } from "@/features/booking/trip";
import { createClient } from "@/lib/supabase/server";

async function ActiveTripBanner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const bookings = await getDriverBookings(user.id);
  const now = new Date();
  const activeTrip = bookings
    .filter((b) => b.status === "confirmed" && new Date(b.end_at).getTime() > now.getTime())
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())[0];
  if (!activeTrip) return null;

  const canExtend = !!(await getExtendEligibility(supabase, activeTrip));

  return (
    <section className="pt-6">
      <Container>
        <TripCard booking={activeTrip} canExtend={canExtend} />
      </Container>
    </section>
  );
}

async function FeaturedSpotsSection() {
  const spots = await getFeaturedSpots();
  if (spots.length === 0) return null;

  return (
    <section className="py-16 sm:py-20">
      <Container className="space-y-8">
        <div className="space-y-2 text-center">
          <h2 className="text-h1 font-semibold tracking-tight text-foreground">Top-rated spots nearby</h2>
          <p className="text-muted-foreground">Real listings, booked and reviewed by real drivers.</p>
        </div>
        <FeaturedSpots spots={spots} />
        <div className="text-center">
          <Link href="/explore" className="text-sm font-medium text-primary hover:underline">
            See all spots →
          </Link>
        </div>
      </Container>
    </section>
  );
}

export default function Home() {
  return (
    <div>
      <Suspense fallback={null}>
        <ActiveTripBanner />
      </Suspense>

      <section className="py-14 sm:py-20">
        <Container className="flex flex-col items-center gap-10 text-center lg:flex-row lg:text-left">
          <div className="max-w-xl lg:flex-1">
            <h1 className="text-display font-semibold tracking-tight text-foreground text-balance">
              Parking and EV charging, from people nearby.
            </h1>
            <p className="mt-4 text-lg text-muted-foreground text-balance">
              Book a driveway, office spot or home charger by the hour in Mysuru
              and Bengaluru — pay online, no calls needed.
            </p>
          </div>
          <div className="flex w-full justify-center lg:flex-1 lg:justify-end">
            <HeroSearch />
          </div>
        </Container>
      </section>

      <section className="border-y border-border bg-muted/40 py-6">
        <Container>
          <TrustStrip />
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <h2 className="mb-10 text-center text-h1 font-semibold tracking-tight text-foreground">
            How it works
          </h2>
          <HowItWorks />
        </Container>
      </section>

      <Suspense
        fallback={
          <Container className="py-16 sm:py-20">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <FeaturedSpotCardSkeleton key={i} />
              ))}
            </div>
          </Container>
        }
      >
        <FeaturedSpotsSection />
      </Suspense>

      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-h1 font-semibold tracking-tight text-foreground text-balance">
              Have a spare spot or charger? Put it to work.
            </h2>
            <p className="mt-4 text-muted-foreground text-balance">
              List your driveway, gated parking, or home EV charger in minutes.
              You set the price and the hours — WattSpot handles bookings and
              payment.
            </p>
          </div>
          <EarningsEstimator />
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="space-y-10">
          <h2 className="text-center text-h1 font-semibold tracking-tight text-foreground">
            Questions, answered
          </h2>
          <LandingFaq />
        </Container>
      </section>

      <Separator />
    </div>
  );
}

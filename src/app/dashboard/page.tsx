import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarX, MapPin, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { Button } from "@/components/ui/button";
import { getDriverBookings } from "@/features/booking/queries";
import { DriverBookingCard } from "@/features/booking/driver-booking-card";
import { TripCard } from "@/features/booking/trip-card";
import { getExtendEligibility } from "@/features/booking/trip";
import { formatRupees } from "@/lib/money";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your WattSpot bookings at a glance.",
  robots: { index: false },
};

export default async function DriverDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const bookings = await getDriverBookings(user.id);

  if (bookings.length === 0) {
    return (
      <Container className="max-w-2xl py-12 sm:py-16">
        <EmptyState
          icon={MapPin}
          title="No bookings yet"
          description="Find a nearby parking spot or EV charger and book your first hour."
          action={
            <Button size="lg" asChild>
              <Link href="/explore">Explore spots</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  const now = new Date();
  // The nearest booking that hasn't ended yet — covers both "starts soon"
  // and "already under way", so the trip card follows the whole visit.
  const activeTrip = bookings
    .filter((b) => b.status === "confirmed" && new Date(b.end_at).getTime() > now.getTime())
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())[0];
  const canExtend = activeTrip ? !!(await getExtendEligibility(supabase, activeTrip)) : false;

  const totalSpent = bookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.total, 0);

  const recent = bookings.filter((b) => b.id !== activeTrip?.id).slice(0, 5);

  return (
    <Container className="max-w-3xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="Dashboard"
        description="Your bookings at a glance."
        action={
          <Button variant="outline" asChild>
            <Link href="/bookings">My bookings</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard icon={Wallet} label="Total spent" value={`₹${formatRupees(totalSpent)}`} />
        <StatCard
          icon={MapPin}
          label="Bookings made"
          value={String(bookings.filter((b) => b.status !== "pending").length)}
        />
      </div>

      {activeTrip ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Your trip</h2>
          <TripCard booking={activeTrip} canExtend={canExtend} />
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent bookings</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/bookings">View all</Link>
          </Button>
        </div>
        {recent.length === 0 ? (
          <EmptyState icon={CalendarX} title="Nothing else to show yet" />
        ) : (
          <FadeInStagger className="space-y-3">
            {recent.map((b) => (
              <FadeInItem key={b.id}>
                <DriverBookingCard booking={b} showBookAgain />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </div>
    </Container>
  );
}

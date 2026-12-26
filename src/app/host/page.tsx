import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BatteryCharging, CalendarClock, IndianRupee, Star, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getHostBookings } from "@/features/booking/queries";
import { HostBookingCard } from "@/features/booking/host-booking-card";
import { computeHostStats, buildEarningsSeries } from "@/features/host/dashboard";
import { EarningsChart } from "@/features/host/earnings-chart";
import { BecomeHostButton } from "@/features/host/become-host-button";
import { MonthlyGoal } from "@/features/host/monthly-goal";
import { formatRupees } from "@/lib/money";
import type { SpotRow } from "@/types/database";

function spotsDescriptor(spots: SpotRow[]): string {
  if (spots.length > 1) return "your spots";
  const type = spots[0]?.spot_type;
  if (type === "charger") return "your charger";
  if (type === "parking") return "your driveway";
  return "your spot";
}

export const metadata: Metadata = {
  title: "Host dashboard",
  description: "A snapshot of how your WattSpot listings are earning.",
  robots: { index: false },
};

export default async function HostDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/host");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_host, monthly_earnings_goal")
    .eq("id", user.id)
    .single();

  if (!profile?.is_host) {
    return (
      <Container className="max-w-2xl py-12 sm:py-16">
        <EmptyState
          icon={BatteryCharging}
          title="Become a host"
          description="Share your idle parking spot or EV charger and start earning — it takes about 5 minutes."
          action={<BecomeHostButton>Become a host</BecomeHostButton>}
        />
      </Container>
    );
  }

  const { data: spots } = await supabase
    .from("spots")
    .select("*")
    .eq("host_id", user.id)
    .limit(50);
  const bookings = await getHostBookings(user.id);

  if (!spots || spots.length === 0) {
    return (
      <Container className="max-w-2xl py-12 sm:py-16">
        <EmptyState
          icon={BatteryCharging}
          title="List your first spot in 5 minutes"
          description="Add photos, set your price and availability, and start getting booked."
          action={
            <Button size="lg" asChild>
              <Link href="/host/new">List your first spot</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  const stats = computeHostStats(bookings, spots);
  const earningsSeries = buildEarningsSeries(bookings);
  const now = new Date();
  const upcoming = bookings
    .filter((b) => b.status === "confirmed" && new Date(b.start_at).getTime() > now.getTime())
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())
    .slice(0, 5);

  return (
    <Container className="max-w-5xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="Host dashboard"
        description="A snapshot of how your listings are doing."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/host/spots">My spots</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/host/bookings">Bookings</Link>
            </Button>
            <Button asChild>
              <Link href="/host/new">Add spot</Link>
            </Button>
          </div>
        }
      />

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="text-lg font-medium text-foreground">
          You&apos;ve earned ₹{formatRupees(stats.thisMonthEarnings)} this month from {spotsDescriptor(spots)}.
        </p>
        <MonthlyGoal thisMonthEarnings={stats.thisMonthEarnings} goal={profile?.monthly_earnings_goal ?? null} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Total earnings"
          value={`₹${formatRupees(stats.totalEarnings)}`}
          hint="After WattSpot's 15% fee"
        />
        <StatCard
          icon={IndianRupee}
          label="This month"
          value={`₹${formatRupees(stats.thisMonthEarnings)}`}
        />
        <StatCard icon={CalendarClock} label="Upcoming bookings" value={String(stats.upcomingCount)} />
        <StatCard
          icon={Star}
          label="Average rating"
          value={stats.avgRating !== null ? stats.avgRating.toFixed(1) : "No ratings yet"}
        />
      </div>

      <Card className="ring-1 ring-foreground/10">
        <CardHeader>
          <CardTitle className="text-base">Earnings, last 30 days</CardTitle>
        </CardHeader>
        <CardContent>
          <EarningsChart points={earningsSeries} />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Upcoming bookings</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/host/bookings">View all</Link>
          </Button>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming bookings" description="Share your listing to get your next booking." />
        ) : (
          <FadeInStagger className="grid gap-4 sm:grid-cols-2">
            {upcoming.map((b) => (
              <FadeInItem key={b.id}>
                <HostBookingCard booking={b} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </div>
    </Container>
  );
}

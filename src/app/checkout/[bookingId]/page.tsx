import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { BackLink } from "@/components/shared/back-link";
import { createClient } from "@/lib/supabase/server";
import { getBookingWithSpot } from "@/features/booking/queries";
import { CheckoutClient } from "@/features/booking/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your booking and pay to confirm it.",
  robots: { index: false },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/checkout/${bookingId}`);

  const booking = await getBookingWithSpot(bookingId);
  if (!booking || booking.driver_id !== user.id) notFound();

  if (booking.status === "confirmed") {
    redirect(`/bookings/${bookingId}`);
  }

  if (booking.status !== "pending") {
    return (
      <Container className="max-w-md py-16 text-center">
        <PageHeader title="This hold is no longer available" />
        <p className="mt-3 text-muted-foreground">
          It looks like this hold expired or was cancelled. Please pick a new time.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href={`/spots/${booking.spot_id}`}>Back to the listing</Link>
        </Button>
      </Container>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .single();

  const place = [booking.spots.locality, booking.spots.city].filter(Boolean).join(", ");

  return (
    <Container className="max-w-lg py-8 sm:py-12">
      <BackLink href={`/spots/${booking.spot_id}`} label="Back to listing" className="mb-4" />
      <PageHeader title="Checkout" description="Review your booking and pay to confirm it." />
      <div className="mt-6">
        <CheckoutClient
          bookingId={booking.id}
          spotTitle={booking.spots.title}
          place={place}
          startAt={booking.start_at}
          endAt={booking.end_at}
          hours={booking.hours}
          pricePerHour={booking.spots.price_per_hour}
          total={booking.total}
          vehicleType={booking.vehicle_type}
          connectorType={booking.connector_type}
          createdAt={booking.created_at}
          userName={profile?.full_name ?? ""}
          userEmail={user.email ?? ""}
          userPhone={profile?.phone ?? ""}
        />
      </div>
    </Container>
  );
}

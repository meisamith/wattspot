import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CircleX, MapPin, Navigation, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Container } from "@/components/shared/container";
import { SuccessBadge } from "@/components/shared/success-badge";
import { BackLink } from "@/components/shared/back-link";
import { createClient } from "@/lib/supabase/server";
import { formatDateTimeIST } from "@/lib/datetime";
import { getBookingWithSpot } from "@/features/booking/queries";
import { bookingReference } from "@/features/booking/reference";
import { PriceBreakdown } from "@/features/booking/price-breakdown";
import { ConfirmationActions } from "@/features/booking/confirmation-actions";
import { RateExperienceDialog } from "@/features/reviews/rate-dialog";
import { getInitials } from "@/lib/utils";
import SpotMiniMap from "@/features/spot/mini-map-loader";

export const metadata: Metadata = {
  title: "Booking confirmation",
  description: "Your WattSpot booking details and receipt.",
  robots: { index: false },
};

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/bookings/${id}`);

  const booking = await getBookingWithSpot(id);
  if (!booking || booking.driver_id !== user.id) notFound();

  if (booking.status === "pending") {
    redirect(`/checkout/${id}`);
  }

  const reference = bookingReference(booking.id);
  const place = [booking.spots.locality, booking.spots.city].filter(Boolean).join(", ");

  if (booking.status === "cancelled") {
    return (
      <Container className="max-w-lg py-10 sm:py-14">
        <BackLink href="/bookings" label="Back to my bookings" className="mb-4" />
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CircleX className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold text-foreground">Booking cancelled</h1>
          <p className="text-sm text-muted-foreground">Reference {reference}</p>
        </div>
        <Card className="mt-6 ring-1 ring-foreground/10">
          <CardContent className="space-y-2 py-5">
            <h2 className="font-semibold text-foreground">{booking.spots.title}</h2>
            <p className="text-sm text-muted-foreground">{place}</p>
            <p className="text-sm text-muted-foreground">{formatDateTimeIST(booking.start_at)}</p>
          </CardContent>
        </Card>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/explore">Find another spot</Link>
        </Button>
      </Container>
    );
  }

  const { data: host } = await supabase
    .from("profiles")
    .select("full_name, phone, avatar_url")
    .eq("id", booking.spots.host_id)
    .maybeSingle();

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${booking.spots.lat},${booking.spots.lng}`;

  return (
    <Container className="max-w-lg space-y-6 py-8 sm:py-12">
      <BackLink href="/bookings" label="Back to my bookings" className="print:hidden" />
      <div className="flex flex-col items-center gap-3 text-center print:hidden">
        <SuccessBadge />
        <h1 className="text-xl font-semibold text-foreground">
          {booking.status === "completed" ? "Booking complete" : "Booking confirmed!"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Reference <span className="font-medium text-foreground">{reference}</span>
        </p>
      </div>

      <Card className="ring-1 ring-foreground/10">
        <CardContent className="space-y-4 py-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold text-foreground">{booking.spots.title}</h2>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {booking.spots.address}
              </p>
            </div>
            <Badge variant={booking.status === "completed" ? "secondary" : "default"}>
              {booking.status === "completed" ? "Completed" : "Confirmed"}
            </Badge>
          </div>

          <SpotMiniMap lat={booking.spots.lat} lng={booking.spots.lng} exact />

          <Button asChild variant="outline" className="w-full">
            <a href={directionsUrl} target="_blank" rel="noreferrer">
              <Navigation className="size-4" />
              Get directions
            </a>
          </Button>

          <Separator />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Starts</span>
              <span className="text-foreground">{formatDateTimeIST(booking.start_at)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ends</span>
              <span className="text-foreground">{formatDateTimeIST(booking.end_at)}</span>
            </div>
            {booking.vehicle_type ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vehicle</span>
                <span className="text-foreground">{booking.vehicle_type}</span>
              </div>
            ) : null}
            {booking.connector_type ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Connector</span>
                <span className="text-foreground">{booking.connector_type}</span>
              </div>
            ) : null}
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={host?.avatar_url ?? undefined} alt="" />
                <AvatarFallback>{getInitials(host?.full_name) || "?"}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm text-muted-foreground">Host</p>
                <p className="font-medium text-foreground">{host?.full_name || "WattSpot host"}</p>
              </div>
            </div>
            {host?.phone ? (
              <Button variant="outline" size="sm" asChild>
                <a href={`tel:${host.phone}`}>
                  <Phone className="size-3.5" />
                  Call
                </a>
              </Button>
            ) : null}
          </div>

          {booking.spots.rules ? (
            <>
              <Separator />
              <div className="space-y-1.5">
                <h3 className="text-sm font-medium text-foreground">Check-in instructions</h3>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{booking.spots.rules}</p>
              </div>
            </>
          ) : null}

          <Separator />
          <PriceBreakdown hours={booking.hours} pricePerHour={booking.spots.price_per_hour} />
        </CardContent>
      </Card>

      <ConfirmationActions
        uid={booking.id}
        title={booking.spots.title}
        description={`WattSpot booking ${reference} at ${booking.spots.title}`}
        location={booking.spots.address}
        startAt={booking.start_at}
        endAt={booking.end_at}
      />

      {booking.status === "completed" && !booking.hasReview ? (
        <RateExperienceDialog
          bookingId={booking.id}
          spotTitle={booking.spots.title}
          trigger={
            <Button size="lg" className="w-full print:hidden">
              Rate your experience
            </Button>
          }
        />
      ) : null}

      <Button asChild variant="ghost" className="w-full print:hidden">
        <Link href="/bookings">Back to my bookings</Link>
      </Button>
    </Container>
  );
}

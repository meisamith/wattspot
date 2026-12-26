import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { createClient } from "@/lib/supabase/server";
import { getDriverBookings } from "@/features/booking/queries";
import { MyBookingsList } from "@/features/booking/my-bookings-list";

export const metadata: Metadata = {
  title: "My bookings",
  description: "Track your upcoming, past and cancelled WattSpot bookings.",
  robots: { index: false },
};

export default async function MyBookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/bookings");

  const bookings = await getDriverBookings(user.id);

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <PageHeader title="My bookings" description="Track your upcoming, past and cancelled bookings." />
      <div className="mt-6">
        <MyBookingsList bookings={bookings} />
      </div>
    </Container>
  );
}

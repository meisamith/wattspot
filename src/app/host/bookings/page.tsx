import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { createClient } from "@/lib/supabase/server";
import { getHostBookings } from "@/features/booking/queries";
import { HostBookingsList } from "@/features/booking/host-bookings-list";

export const metadata: Metadata = {
  title: "Bookings",
  description: "Bookings across all of your WattSpot listings.",
  robots: { index: false },
};

export default async function HostBookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/host/bookings");

  const bookings = await getHostBookings(user.id);

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <PageHeader title="Bookings" description="Bookings across all of your spots." />
      <div className="mt-6">
        <HostBookingsList bookings={bookings} />
      </div>
    </Container>
  );
}

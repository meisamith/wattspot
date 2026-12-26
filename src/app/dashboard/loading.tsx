import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { StatCardSkeleton, BookingCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-3xl space-y-8 py-8 sm:py-12">
      <PageHeader title="Dashboard" description="Your bookings at a glance." />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="space-y-3">
        <BookingCardSkeleton />
        <BookingCardSkeleton />
        <BookingCardSkeleton />
      </div>
    </Container>
  );
}

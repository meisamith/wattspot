import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { HostBookingCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <PageHeader title="Bookings" description="Bookings across all of your spots." />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <HostBookingCardSkeleton key={i} />
        ))}
      </div>
    </Container>
  );
}

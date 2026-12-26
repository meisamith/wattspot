import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCardSkeleton, HostBookingCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-5xl space-y-8 py-8 sm:py-12">
      <PageHeader title="Host dashboard" description="A snapshot of how your listings are doing." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        <HostBookingCardSkeleton />
        <HostBookingCardSkeleton />
      </div>
    </Container>
  );
}

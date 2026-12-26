import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <PageHeader title="My bookings" description="Track your upcoming, past and cancelled bookings." />
      <div className="mt-6 space-y-4">
        <div className="flex gap-1 rounded-lg bg-muted p-[3px]">
          <Skeleton className="h-[26px] w-28 rounded-md" />
          <Skeleton className="h-[26px] w-20 rounded-md" />
          <Skeleton className="h-[26px] w-24 rounded-md" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </Container>
  );
}

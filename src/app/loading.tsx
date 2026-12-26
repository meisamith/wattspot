import { Container } from "@/components/shared/container";
import { Skeleton } from "@/components/ui/skeleton";
import { FeaturedSpotCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div>
      <section className="py-14 sm:py-20">
        <Container className="flex flex-col items-center gap-10 text-center lg:flex-row lg:text-left">
          <div className="max-w-xl space-y-4 lg:flex-1">
            <Skeleton className="h-10 w-full max-w-md" />
            <Skeleton className="h-10 w-2/3 max-w-sm" />
            <Skeleton className="mt-2 h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-3/4 max-w-sm" />
          </div>
          <div className="w-full max-w-xl lg:flex-1">
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </Container>
      </section>
      <section className="border-y border-border bg-muted/40 py-6">
        <Container className="flex justify-center">
          <Skeleton className="h-4 w-2/3 max-w-md" />
        </Container>
      </section>
      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <FeaturedSpotCardSkeleton key={i} />
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}

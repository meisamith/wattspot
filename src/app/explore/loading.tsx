import { Skeleton } from "@/components/ui/skeleton";
import { ExploreSpotCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="flex h-[calc(100svh-4rem)] flex-col">
      <div className="space-y-3 border-b border-border bg-background px-4 py-3 sm:px-6">
        <Skeleton className="h-11 w-full rounded-lg" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
        </div>
      </div>
      <div className="relative flex-1 overflow-hidden lg:grid lg:grid-cols-[minmax(360px,420px)_1fr]">
        <div className="space-y-3 overflow-y-auto p-4 sm:p-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <ExploreSpotCardSkeleton key={i} />
          ))}
        </div>
        <div className="hidden bg-muted lg:block" />
      </div>
    </div>
  );
}

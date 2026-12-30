import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="relative h-[calc(100dvh-4rem-1px)] min-h-[560px] overflow-hidden">
      <Skeleton className="absolute inset-0 rounded-none" />
      <div className="absolute inset-x-4 top-4 space-y-2">
        <Skeleton className="h-[52px] w-full rounded-full" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-24 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1/2 rounded-t-3xl border-t border-border bg-background" />
    </div>
  );
}

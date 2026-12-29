import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Dedicated, layout-matched skeletons — each one mirrors the real
// component's structure (same heights, radii, grid) so swapping in the
// real content causes zero layout shift. Keep these in sync with their
// counterparts: StatCard, ExploreSpotCard, host SpotCard, DriverBookingCard,
// HostBookingCard, and the admin TableShell.

export function StatCardSkeleton() {
  return (
    <Card className="ring-1 ring-foreground/10">
      <CardContent className="space-y-2 py-5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 rounded-sm" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-7 w-24" />
      </CardContent>
    </Card>
  );
}

export function ExploreSpotCardSkeleton() {
  return (
    <div className="flex gap-3 rounded-xl border border-border p-3">
      <Skeleton className="size-24 shrink-0 rounded-lg sm:size-28" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
        </div>
        <Skeleton className="mt-2 h-4 w-1/2" />
        <Skeleton className="mt-1.5 h-3.5 w-1/3" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-4 w-12" />
        </div>
      </div>
    </div>
  );
}

export function NearbySpotCardSkeleton() {
  return (
    <div className="w-[250px] shrink-0 overflow-hidden rounded-2xl bg-card shadow-md shadow-black/5">
      <Skeleton className="h-32 w-full rounded-none" />
      <div className="space-y-2 p-3.5">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
    </div>
  );
}

export function HostSpotCardSkeleton() {
  return (
    <Card className="overflow-hidden ring-1 ring-foreground/10">
      <Skeleton className="aspect-video w-full rounded-none" />
      <CardContent className="space-y-3 pt-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4.5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <Skeleton className="h-4.5 w-16" />
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <Skeleton className="h-5 w-20" />
          <div className="flex items-center gap-1">
            <Skeleton className="size-7 rounded-md" />
            <Skeleton className="size-7 rounded-md" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function BookingCardSkeleton() {
  return (
    <Card className="overflow-hidden ring-1 ring-foreground/10">
      <div className="flex gap-3 p-3 sm:p-4">
        <Skeleton className="size-20 shrink-0 rounded-lg sm:size-24" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-4.5 w-1/2" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4.5 w-16" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-8 w-24 rounded-lg" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </div>
      </div>
    </Card>
  );
}

export function HostBookingCardSkeleton() {
  return (
    <Card className="ring-1 ring-foreground/10">
      <CardContent className="space-y-3 py-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5">
            <Skeleton className="h-4.5 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-4.5 w-14" />
        </div>
      </CardContent>
    </Card>
  );
}

export function FeaturedSpotCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <Skeleton className="aspect-4/3 w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-10 w-5/6" />
        <Skeleton className="h-4 w-1/2" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      </div>
    </div>
  );
}

export function AuthCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-6 flex justify-center">
        <Skeleton className="h-8 w-32 rounded-md" />
      </div>
      <Card className="ring-1 ring-foreground/10">
        <CardContent className="space-y-5 px-6 py-6 sm:px-8 sm:py-8">
          <div className="space-y-2 text-center">
            <Skeleton className="mx-auto h-6 w-40" />
            <Skeleton className="mx-auto h-4 w-56" />
          </div>
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}

export function HostWizardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-24" />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-10" />
        </div>
        <Skeleton className="h-1 w-full rounded-full" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
      <div className="flex items-center justify-between border-t border-border pt-4">
        <Skeleton className="h-11 w-20 rounded-lg" />
        <Skeleton className="h-11 w-20 rounded-lg" />
      </div>
    </div>
  );
}

export function AdminTableSkeleton({ columns = 5, rows = 6 }: { columns?: number; rows?: number }) {
  return (
    <div className="space-y-3">
      <Skeleton className="h-9 w-full max-w-sm rounded-lg" />
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {Array.from({ length: columns }).map((_, i) => (
                <th key={i} className="px-3 py-2.5">
                  <Skeleton className="h-3.5 w-16" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r} className="border-b border-border last:border-0">
                {Array.from({ length: columns }).map((_, c) => (
                  <td key={c} className="px-3 py-3">
                    <Skeleton className="h-4 w-full max-w-24" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

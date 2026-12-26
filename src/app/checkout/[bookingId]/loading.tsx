import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <Container className="max-w-lg py-8 sm:py-12">
      <Skeleton className="mb-4 h-5 w-24" />
      <PageHeader title="Checkout" description="Review your booking and pay to confirm it." />
      <div className="mt-6 space-y-6">
        <div className="space-y-4 rounded-xl border border-border p-5">
          <div className="space-y-1.5">
            <Skeleton className="h-4.5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-px w-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
          <Skeleton className="h-px w-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
        <div className="space-y-3 rounded-xl border border-border p-5 text-center">
          <Skeleton className="mx-auto h-4 w-48" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      </div>
    </Container>
  );
}

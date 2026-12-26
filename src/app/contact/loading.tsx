import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <Container className="max-w-xl py-8 sm:py-12">
      <PageHeader title="Contact us" description="WattSpot is in beta, so your message genuinely shapes what we fix next." />
      <div className="mt-8 space-y-5 rounded-xl border border-border p-6">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    </Container>
  );
}

import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCardSkeleton, AdminTableSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-6xl space-y-8 py-8 sm:py-12">
      <PageHeader title="Admin" description="Platform-wide stats and management." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <div className="space-y-4">
        <div className="flex gap-1 rounded-lg bg-muted p-[3px]">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[26px] w-20 rounded-md" />
          ))}
        </div>
        <AdminTableSkeleton columns={5} rows={6} />
      </div>
    </Container>
  );
}

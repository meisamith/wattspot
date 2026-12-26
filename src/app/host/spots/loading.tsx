import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { HostSpotCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-5xl py-8 sm:py-12">
      <PageHeader title="My spots" description="Manage the parking spots and chargers you've listed." />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <HostSpotCardSkeleton key={i} />
        ))}
      </div>
    </Container>
  );
}

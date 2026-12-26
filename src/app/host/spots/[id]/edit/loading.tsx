import { Container } from "@/components/shared/container";
import { HostWizardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <HostWizardSkeleton />
    </Container>
  );
}

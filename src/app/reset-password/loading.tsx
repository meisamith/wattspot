import { Container } from "@/components/shared/container";
import { AuthCardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <Container className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center py-12">
      <AuthCardSkeleton fields={2} />
    </Container>
  );
}

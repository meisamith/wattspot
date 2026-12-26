import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/shared/container";

export default function NotFound() {
  return (
    <Container className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <MapPinOff className="size-6" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold text-foreground">This spot isn&apos;t available</h1>
      <p className="max-w-sm text-muted-foreground">
        It may have been removed or paused by the host. Let&apos;s find you another one.
      </p>
      <Button asChild size="lg">
        <Link href="/explore">Explore other spots</Link>
      </Button>
    </Container>
  );
}

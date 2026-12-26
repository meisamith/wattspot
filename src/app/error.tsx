"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/shared/container";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-danger/10 text-danger">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold text-foreground">This page hit a snag</h1>
      <p className="max-w-sm text-muted-foreground">
        This one&apos;s on us — try again. If it keeps happening, let us know from the feedback
        button.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/explore">Explore spots</Link>
        </Button>
        <Button asChild variant="ghost" size="lg">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </Container>
  );
}

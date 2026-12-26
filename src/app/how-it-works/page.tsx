import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { HowItWorks } from "@/features/landing/how-it-works";

export const metadata: Metadata = {
  title: "How it works",
  description: "How booking a spot and listing a spot work on WattSpot.",
};

export default function HowItWorksPage() {
  return (
    <Container className="max-w-2xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="How WattSpot works"
        description="Booking a spot or listing one both take a few minutes."
      />
      <HowItWorks />
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-foreground">Ready to get started?</p>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/explore">Explore spots</Link>
          </Button>
          <Button asChild>
            <Link href="/host/new">List your spot</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}

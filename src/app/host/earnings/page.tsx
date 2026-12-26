import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { EarningsEstimator } from "@/features/landing/earnings-estimator";

export const metadata: Metadata = {
  title: "Host earnings",
  description: "Estimate what you could earn hosting a parking spot or EV charger on WattSpot.",
};

export default function HostEarningsPage() {
  return (
    <Container className="max-w-xl space-y-6 py-8 sm:py-12">
      <PageHeader
        title="What you could earn"
        description="You set the price and the hours — WattSpot takes a flat 15% to handle bookings and payment."
      />
      <EarningsEstimator />
    </Container>
  );
}

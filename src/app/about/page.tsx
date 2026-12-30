import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Handshake, MapPin } from "lucide-react";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { TrustStrip } from "@/features/landing/trust-strip";
import { EarningsEstimator } from "@/features/landing/earnings-estimator";
import { LandingFaq } from "@/features/landing/faq";

export const metadata: Metadata = {
  title: "About",
  description:
    "WattSpot is a marketplace for idle parking spots and EV chargers in Mysuru and Bengaluru, shared by neighbours.",
};

const VALUES = [
  {
    icon: MapPin,
    title: "Local-first",
    description: "Built around how Mysuru and Bengaluru actually park and charge — gated homes, offices, and shops with a spare spot.",
  },
  {
    icon: ShieldCheck,
    title: "Safe by default",
    description: "Payments are held by Razorpay until a booking is confirmed, and every listing shows real photos and reviews.",
  },
  {
    icon: Handshake,
    title: "Fair for both sides",
    description: "Hosts set their own price. WattSpot takes a flat 15% to run payments, support and the app — nothing hidden.",
  },
];

export default function AboutPage() {
  return (
    <Container className="max-w-2xl space-y-10 py-8 sm:py-12">
      <PageHeader
        title="About WattSpot"
        description="Parking and EV charging, from people nearby."
      />

      <div className="space-y-4">
        <p className="text-muted-foreground">
          WattSpot started with a simple problem: there&apos;s more parking and charging capacity
          in Mysuru and Bengaluru than anyone realises — it&apos;s just sitting behind gates,
          in offices after hours, and in driveways nobody uses all day. We built WattSpot so
          that spot can be booked by the hour, and so the person sharing it gets paid for it.
        </p>
        <p className="text-muted-foreground">
          We&apos;re still early — WattSpot is in public beta, which means things move fast and
          we lean on feedback from the people actually using it. If something&apos;s confusing
          or broken, the feedback button in the corner goes straight to the team.
        </p>
      </div>

      <TrustStrip />

      <div className="space-y-4">
        <h2 className="text-h3 font-semibold text-foreground">What we believe</h2>
        <div className="space-y-5">
          {VALUES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium text-foreground">{title}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div id="earn" className="scroll-mt-20 space-y-4">
        <h2 className="text-h3 font-semibold text-foreground text-balance">
          Have a spare spot or charger? Put it to work.
        </h2>
        <p className="text-muted-foreground text-balance">
          List your driveway, gated parking, or home EV charger in minutes. You set the price
          and the hours — WattSpot handles bookings and payment.
        </p>
        <EarningsEstimator />
      </div>

      <div className="space-y-4">
        <h2 className="text-h3 font-semibold text-foreground">Questions, answered</h2>
        <LandingFaq />
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-foreground">Have a spot to share, or need one right now?</p>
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

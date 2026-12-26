import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The plain-language terms for using WattSpot.",
};

export default function TermsPage() {
  return (
    <Container className="max-w-2xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="Terms of service"
        description="Last updated when WattSpot launched in beta. Written in plain language on purpose."
      />

      <div className="space-y-6 text-muted-foreground">
        <p>
          WattSpot is a public beta. That means the app is genuinely in use, but features,
          pricing, and these terms may change as we learn from real bookings. We&apos;ll always
          try to give notice before anything that affects a booking already in progress.
        </p>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">What WattSpot is</h2>
          <p>
            WattSpot connects drivers who need a parking spot or EV charger with hosts who have
            one to share, for an hourly fee the host sets. WattSpot is the platform that handles
            discovery, booking and payment — it is not the owner of any listed spot, and is not a
            party to the parking or charging arrangement itself.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Accounts</h2>
          <p>
            You need an account to book or list a spot. You&apos;re responsible for keeping your
            login secure and for the accuracy of the details you provide, including your phone
            number — it&apos;s shared with the other party only once a booking is confirmed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Listing a spot</h2>
          <p>
            As a host, you confirm you&apos;re allowed to offer the spot you list (it&apos;s your
            own, or you have permission to share it). You set your own price and availability, and
            can pause or remove a listing at any time — existing confirmed bookings still honour
            the price agreed at the time of booking.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Booking and payment</h2>
          <p>
            Payments are processed by Razorpay. WattSpot takes a 15% platform fee from the
            host&apos;s payout on each completed booking — the driver pays the price shown at
            checkout, with no extra markup. See the{" "}
            <a href="/refund-policy" className="underline underline-offset-4 hover:text-foreground">
              refund policy
            </a>{" "}
            for cancellations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Conduct</h2>
          <p>
            Treat the spot, and the person on the other side of the booking, the way you&apos;d
            want to be treated. Misuse — fake listings, no-shows, damage, harassment — can get an
            account suspended. Report a problem from a booking&apos;s page or the feedback button.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Liability</h2>
          <p>
            WattSpot facilitates the booking but isn&apos;t responsible for the condition of a
            listed spot, a vehicle parked there, or disputes between a host and a driver outside
            what the platform itself controls (payment, booking confirmation, refunds per policy).
          </p>
        </section>

        <p className="text-sm">
          Questions about these terms? Reach us through the{" "}
          <a href="/contact" className="underline underline-offset-4 hover:text-foreground">
            contact page
          </a>
          .
        </p>
      </div>
    </Container>
  );
}

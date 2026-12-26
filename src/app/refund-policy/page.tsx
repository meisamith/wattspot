import type { Metadata } from "next";
import { CircleCheck, CircleX } from "lucide-react";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Refund policy",
  description: "Free cancellation up to 2 hours before your booking starts — otherwise no refund.",
};

export default function RefundPolicyPage() {
  return (
    <Container className="max-w-2xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="Refund policy"
        description="One simple rule, so it's never a surprise at the time you need it least."
      />

      <div className="space-y-4">
        <div className="flex gap-3 rounded-xl border border-border bg-muted/40 p-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
            <CircleCheck className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium text-foreground">More than 2 hours before your start time</p>
            <p className="text-sm text-muted-foreground">
              Cancel any time and get a full refund to your original payment method, usually
              within a few business days via Razorpay.
            </p>
          </div>
        </div>
        <div className="flex gap-3 rounded-xl border border-border bg-muted/40 p-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <CircleX className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-medium text-foreground">Within 2 hours of your start time</p>
            <p className="text-sm text-muted-foreground">
              The booking isn&apos;t eligible for a refund — the host has already held the spot
              for you and turned away other bookings for that slot.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6 text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Unpaid holds</h2>
          <p>
            A booking that hasn&apos;t been paid for yet (still on the payment-hold screen) can
            be cancelled at any time with nothing to refund — you simply free up the slot. Unpaid
            holds also expire automatically after 10 minutes if payment isn&apos;t completed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">If a spot isn&apos;t as listed</h2>
          <p>
            If you arrive and the spot genuinely isn&apos;t available as booked — occupied,
            inaccessible, or materially different from the listing — contact the host first from
            your booking page, then reach us from the{" "}
            <a href="/contact" className="underline underline-offset-4 hover:text-foreground">
              contact page
            </a>{" "}
            and we&apos;ll look into a refund outside the normal window.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Host-side cancellations</h2>
          <p>
            If a host cancels a confirmed booking, the driver always gets a full refund,
            regardless of how close it is to the start time.
          </p>
        </section>

        <p className="text-sm">
          WattSpot is in beta — if a situation doesn&apos;t fit neatly into this policy, tell us
          through the contact page and we&apos;ll sort it out directly.
        </p>
      </div>
    </Container>
  );
}

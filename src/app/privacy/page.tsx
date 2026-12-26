import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What WattSpot collects, why, and how it's shared — in plain language.",
};

export default function PrivacyPage() {
  return (
    <Container className="max-w-2xl space-y-8 py-8 sm:py-12">
      <PageHeader
        title="Privacy policy"
        description="WattSpot is in beta — this policy covers what we collect today and keeps growing as the app does."
      />

      <div className="space-y-6 text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">What we collect</h2>
          <p>
            Your name, email and phone number when you create an account; a listing&apos;s
            address, photos and price when you host; and booking details (time, vehicle,
            connector type) when you book. Payment card details are never seen or stored by
            WattSpot — Razorpay handles those directly.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">How it&apos;s used</h2>
          <p>
            To run the core booking flow: matching drivers with nearby spots, confirming
            payments, and sending the handful of notifications that keep a booking on track
            (confirmation, reminders, cancellations). We don&apos;t sell your data, and we
            don&apos;t use it for advertising.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">What&apos;s shared, and with whom</h2>
          <p>
            A host and driver only see each other&apos;s name, phone number and the exact address
            once a booking is confirmed — never before. Payment details go to Razorpay to process
            the transaction. We don&apos;t share your information with anyone else.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Your choices</h2>
          <p>
            You can update your profile details, change your password, or ask us to delete your
            account at any time from the profile page or the contact page. Deleting your account
            removes your personal details; past booking records are kept in anonymised form for
            accounting purposes.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-h3 font-semibold text-foreground">Cookies and storage</h2>
          <p>
            WattSpot uses only the storage it needs to keep you signed in and to remember small
            preferences on your device (like your last map view or a draft listing) — no
            third-party tracking or ad cookies.
          </p>
        </section>

        <p className="text-sm">
          Questions about your data? Reach us through the{" "}
          <a href="/contact" className="underline underline-offset-4 hover:text-foreground">
            contact page
          </a>
          .
        </p>
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "@/features/feedback/contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch with the WattSpot team — bugs, ideas, or anything else.",
};

export default function ContactPage() {
  return (
    <Container className="max-w-xl py-8 sm:py-12">
      <PageHeader
        title="Contact us"
        description="WattSpot is in beta, so your message genuinely shapes what we fix next."
      />
      <Card className="mt-8 ring-1 ring-foreground/10">
        <CardContent className="py-6">
          <ContactForm />
        </CardContent>
      </Card>
    </Container>
  );
}

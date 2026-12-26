import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollStagger, ScrollItem } from "@/components/shared/fade-in";

const FAQS = [
  {
    question: "Is it safe to pay a stranger online?",
    answer:
      "Every payment goes through Razorpay, not directly to the host — WattSpot holds it until your slot is confirmed, and releases it to the host only after. We never see or store your card details.",
  },
  {
    question: "What if the host's connector doesn't match my car?",
    answer:
      "Each listing shows its exact connector type (CCS2, Type 2, Bharat AC-001, a 15A socket, or CHAdeMO) before you book — the booking form only lets you pick a connector the spot actually supports, so there's no surprise on arrival.",
  },
  {
    question: "Can I cancel if my plans change?",
    answer:
      "Yes — cancel any time up to 2 hours before your booking starts for a full refund. Cancelling closer to the start time isn't eligible for a refund, since the host has held the spot for you.",
  },
  {
    question: "How do I know the host is real and the spot exists?",
    answer:
      "Hosts list under their verified WattSpot profile, and every listing shows real photos, exact availability, and reviews from past drivers. You also get the host's contact details once your booking is confirmed.",
  },
  {
    question: "What does WattSpot's 15% fee actually pay for?",
    answer:
      "It covers payment processing, listing verification, in-app support, and running the platform — hosts set their own price, and that 15% comes out of the booking total, not added on top for you.",
  },
  {
    question: "What happens if I'm late, or the spot is occupied when I arrive?",
    answer:
      "Message the host directly from your booking — their number is shared once confirmed. If a listed spot genuinely isn't available as booked, contact us from the booking page and we'll help sort out a refund.",
  },
  {
    question: "Do I need a charging cable, or does the host provide one?",
    answer:
      "Most listings expect you to bring your own cable — this is called out in the spot's house rules if the host provides one instead. When in doubt, message the host before you head over.",
  },
  {
    question: "Can I list a spot I don't own, like a rented flat's parking?",
    answer:
      "Only list a spot you're authorised to share — e.g. your own allotted parking, or a shop/office spot you manage. If you rent, it's worth a quick check with your landlord or society first.",
  },
];

export function LandingFaq() {
  return (
    <ScrollStagger staggerMs={30} className="mx-auto w-full max-w-2xl">
      <Accordion type="single" collapsible className="w-full">
        {FAQS.map((faq, i) => (
          <ScrollItem key={faq.question}>
            <AccordionItem value={`faq-${i}`}>
              <AccordionTrigger className="text-base">{faq.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
            </AccordionItem>
          </ScrollItem>
        ))}
      </Accordion>
    </ScrollStagger>
  );
}

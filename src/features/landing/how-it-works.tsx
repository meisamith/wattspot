import { Search, CalendarCheck, KeyRound, ListPlus, Settings2, Wallet } from "lucide-react";
import { ScrollStagger, ScrollItem } from "@/components/shared/fade-in";

const DRIVER_STEPS = [
  { icon: Search, title: "Search your area", description: "Find parking or a charger near where you're headed." },
  { icon: CalendarCheck, title: "Book by the hour", description: "Pick a time slot and pay securely online." },
  { icon: KeyRound, title: "Show up and go", description: "Get the exact address and host contact after booking." },
];

const HOST_STEPS = [
  { icon: ListPlus, title: "List your spot", description: "Add photos, your price, and the hours it's free." },
  { icon: Settings2, title: "Stay in control", description: "Accept bookings only when you're free — pause anytime." },
  { icon: Wallet, title: "Get paid", description: "Earn after each booking, minus WattSpot's 15% fee." },
];

function StepList({ steps }: { steps: typeof DRIVER_STEPS }) {
  return (
    <ol className="space-y-5">
      {steps.map((step, i) => (
        <li key={step.title} className="flex gap-4">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <step.icon className="size-4.5" aria-hidden="true" />
            <span className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {i + 1}
            </span>
          </span>
          <div>
            <p className="font-medium text-foreground">{step.title}</p>
            <p className="text-sm text-muted-foreground">{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function HowItWorks() {
  return (
    <ScrollStagger className="grid gap-10 sm:grid-cols-2" staggerMs={100}>
      <ScrollItem>
        <h3 className="mb-6 text-h2 font-semibold tracking-tight text-foreground">For drivers</h3>
        <StepList steps={DRIVER_STEPS} />
      </ScrollItem>
      <ScrollItem>
        <h3 className="mb-6 text-h2 font-semibold tracking-tight text-foreground">For hosts</h3>
        <StepList steps={HOST_STEPS} />
      </ScrollItem>
    </ScrollStagger>
  );
}

import { ShieldCheck, BadgeCheck, Clock3 } from "lucide-react";
import { ScrollStagger, ScrollItem } from "@/components/shared/fade-in";

const ITEMS = [
  { icon: ShieldCheck, label: "Secure payments by Razorpay" },
  { icon: BadgeCheck, label: "Verified hosts" },
  { icon: Clock3, label: "Free cancellation up to 2 hours before" },
];

export function TrustStrip() {
  return (
    <ScrollStagger className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
      {ITEMS.map(({ icon: Icon, label }) => (
        <ScrollItem key={label} className="flex items-center gap-2">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          {label}
        </ScrollItem>
      ))}
    </ScrollStagger>
  );
}

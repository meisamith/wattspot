import { cn } from "@/lib/utils";

/** The one recurring "available now" signal — a soft pulsing lime dot.
 * Always paired with the words "Available now" nearby; never the only cue. */
export function AvailableDot({ className }: { className?: string }) {
  return <span className={cn("wattspot-available-dot", className)} aria-hidden="true" />;
}

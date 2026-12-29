import { Separator } from "@/components/ui/separator";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { computeBookingPrice } from "@/lib/money";
import { formatDuration } from "@/lib/time-format";

export function PriceBreakdown({
  hours,
  pricePerHour,
  audience = "driver",
}: {
  hours: number;
  pricePerHour: number;
  /** Drivers pay the subtotal in full — the service fee comes out of the
   * host's payout, not added on top — so showing it as a line item on
   * driver screens reads as a charge that mysteriously doesn't count
   * toward the total. Hosts are the only audience it should ever appear
   * for, and there it's shown as a deduction from their payout instead. */
  audience?: "driver" | "host";
}) {
  const price = computeBookingPrice(pricePerHour, hours);

  return (
    <div className="space-y-1.5 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">
          {formatDuration(hours)} × ₹{pricePerHour}/hr
        </span>
        <span className="text-foreground">
          ₹<AnimatedNumber value={price.subtotal} format="rupees" />
        </span>
      </div>
      {audience === "host" ? (
        <div className="flex items-center justify-between text-muted-foreground">
          <span>WattSpot service fee (15%)</span>
          <span>
            −₹<AnimatedNumber value={price.platformFee} format="rupees" />
          </span>
        </div>
      ) : null}
      <Separator className="my-2" />
      <div className="flex items-center justify-between font-semibold text-foreground">
        <span>{audience === "host" ? "Your payout" : "Total"}</span>
        <span>
          ₹<AnimatedNumber value={audience === "host" ? price.hostPayout : price.total} format="rupees" />
        </span>
      </div>
      {audience === "driver" ? <p className="text-xs text-muted-foreground">GST not included.</p> : null}
    </div>
  );
}

import { Separator } from "@/components/ui/separator";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { computeBookingPrice, formatRupees } from "@/lib/money";

export function PriceBreakdown({
  hours,
  pricePerHour,
}: {
  hours: number;
  pricePerHour: number;
}) {
  const price = computeBookingPrice(pricePerHour, hours);

  return (
    <div className="space-y-1.5 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">
          {hours} hr{hours !== 1 ? "s" : ""} × ₹{pricePerHour}/hr
        </span>
        <span className="text-foreground">
          ₹<AnimatedNumber value={price.subtotal} format={formatRupees} />
        </span>
      </div>
      <div className="flex items-center justify-between text-muted-foreground">
        <span>WattSpot service fee (15%, paid by host)</span>
        <span>
          ₹<AnimatedNumber value={price.platformFee} format={formatRupees} />
        </span>
      </div>
      <Separator className="my-2" />
      <div className="flex items-center justify-between font-semibold text-foreground">
        <span>Total</span>
        <span>
          ₹<AnimatedNumber value={price.total} format={formatRupees} />
        </span>
      </div>
      <p className="text-xs text-muted-foreground">GST not included.</p>
    </div>
  );
}

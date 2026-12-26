import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

/** WattSpot's one recurring shape for a price — a rounded tag with a tiny
 * bolt, shared by map pins, cards and list rows so a price always looks the
 * same no matter where you see it. */
export function PricePin({
  amount,
  suffix = "/hr",
  className,
}: {
  amount: number;
  suffix?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-sm font-semibold tabular-nums text-primary-foreground",
        className,
      )}
    >
      <Zap className="size-3 shrink-0 fill-current" aria-hidden="true" />
      ₹{amount}
      {suffix}
    </span>
  );
}

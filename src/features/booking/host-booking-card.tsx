import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTimeIST } from "@/lib/datetime";
import { formatRupees } from "@/lib/money";
import { getInitials } from "@/lib/utils";
import { BookingStatusBadge } from "./status-badge";
import { PriceBreakdown } from "./price-breakdown";
import type { HostBookingRow } from "./queries";

export function HostBookingCard({ booking }: { booking: HostBookingRow }) {
  return (
    <Card className="ring-1 ring-foreground/10">
      <CardContent className="space-y-3 py-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-medium text-foreground">{booking.spots.title}</h3>
            <p className="text-sm text-muted-foreground">{formatDateTimeIST(booking.start_at)}</p>
          </div>
          <BookingStatusBadge status={booking.status} />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              <AvatarFallback>{getInitials(booking.driver?.full_name) || "?"}</AvatarFallback>
            </Avatar>
            <span className="text-sm text-foreground">{booking.driver?.full_name || "A driver"}</span>
          </div>
          <p className="font-semibold text-foreground">
            {booking.status === "cancelled" ? "—" : `₹${formatRupees(booking.host_payout)}`}
          </p>
        </div>
        {booking.status !== "cancelled" ? (
          <details className="group text-sm">
            <summary className="cursor-pointer list-none text-xs font-medium text-muted-foreground hover:text-foreground">
              How this payout was calculated
            </summary>
            <div className="mt-2 border-t border-border pt-2">
              <PriceBreakdown hours={booking.hours} pricePerHour={booking.spots.price_per_hour} audience="host" />
            </div>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

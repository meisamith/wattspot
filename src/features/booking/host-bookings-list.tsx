"use client";

"use client";

import { CalendarX } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { HostBookingCard } from "./host-booking-card";
import type { HostBookingRow } from "./queries";

export function HostBookingsList({ bookings }: { bookings: HostBookingRow[] }) {
  const upcoming = bookings.filter((b) => b.status === "pending" || b.status === "confirmed");
  const past = bookings.filter((b) => b.status === "completed" || b.status === "cancelled");

  return (
    <Tabs defaultValue="upcoming">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming" className="mt-4">
        {upcoming.length === 0 ? (
          <EmptyState icon={CalendarX} title="No upcoming bookings" description="New bookings for your spots will show up here." />
        ) : (
          <FadeInStagger className="space-y-3">
            {upcoming.map((b) => (
              <FadeInItem key={b.id}>
                <HostBookingCard booking={b} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </TabsContent>

      <TabsContent value="past" className="mt-4">
        {past.length === 0 ? (
          <EmptyState icon={CalendarX} title="No past bookings yet" />
        ) : (
          <FadeInStagger className="space-y-3">
            {past.map((b) => (
              <FadeInItem key={b.id}>
                <HostBookingCard booking={b} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </TabsContent>
    </Tabs>
  );
}

"use client";

"use client";

import Link from "next/link";
import { CalendarX } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInStagger, FadeInItem } from "@/components/shared/fade-in";
import { DriverBookingCard } from "./driver-booking-card";
import type { BookingWithSpot } from "./queries";

export function MyBookingsList({ bookings }: { bookings: BookingWithSpot[] }) {
  const upcoming = bookings.filter((b) => b.status === "pending" || b.status === "confirmed");
  const past = bookings.filter((b) => b.status === "completed");
  const cancelled = bookings.filter((b) => b.status === "cancelled");

  return (
    <Tabs defaultValue="upcoming">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming" className="mt-4">
        {upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarX}
            title="No upcoming bookings"
            description="Find a spot and book your first hour."
            action={
              <Button asChild>
                <Link href="/explore">Explore spots</Link>
              </Button>
            }
          />
        ) : (
          <FadeInStagger className="space-y-3">
            {upcoming.map((b) => (
              <FadeInItem key={b.id}>
                <DriverBookingCard booking={b} />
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
                <DriverBookingCard booking={b} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </TabsContent>

      <TabsContent value="cancelled" className="mt-4">
        {cancelled.length === 0 ? (
          <EmptyState icon={CalendarX} title="No cancelled bookings" />
        ) : (
          <FadeInStagger className="space-y-3">
            {cancelled.map((b) => (
              <FadeInItem key={b.id}>
                <DriverBookingCard booking={b} />
              </FadeInItem>
            ))}
          </FadeInStagger>
        )}
      </TabsContent>
    </Tabs>
  );
}

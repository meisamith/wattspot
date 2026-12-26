"use client";

import { CalendarPlus, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildBookingICS, downloadTextFile } from "@/lib/ics";

export function ConfirmationActions({
  uid,
  title,
  description,
  location,
  startAt,
  endAt,
}: {
  uid: string;
  title: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
}) {
  function handleAddToCalendar() {
    const ics = buildBookingICS({ uid, title, description, location, startAt, endAt });
    downloadTextFile(`wattspot-${uid}.ics`, ics, "text/calendar;charset=utf-8");
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row print:hidden">
      <Button variant="outline" className="flex-1" onClick={handleAddToCalendar}>
        <CalendarPlus />
        Add to calendar
      </Button>
      <Button variant="outline" className="flex-1" onClick={() => window.print()}>
        <Printer />
        Print / Save receipt
      </Button>
    </div>
  );
}

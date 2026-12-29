import { getISTParts } from "@/lib/datetime";
import type { AvailabilityRow, VehicleType } from "@/types/database";

export type AvailabilityWindow = { start: string; end: string };

export const DURATION_STEP_MINUTES = 30;
export const MIN_BOOKING_HOURS = 0.5;
export const MAX_BOOKING_HOURS = 12;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function dateKeyOf(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function windowsForDay(
  availability: Pick<AvailabilityRow, "day_of_week" | "start_time" | "end_time">[],
  dayOfWeek: number,
): AvailabilityWindow[] {
  return availability
    .filter((a) => a.day_of_week === dayOfWeek)
    .map((a) => ({ start: a.start_time.slice(0, 5), end: a.end_time.slice(0, 5) }))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function hasAvailabilityOnDay(availability: AvailabilityRow[], dayOfWeek: number): boolean {
  return availability.some((a) => a.day_of_week === dayOfWeek);
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${pad(h)}:${pad(m)}`;
}

// 30-minute-step start-time ("Arrive") options within the day's availability
// windows — any slot that leaves room for at least the minimum booking length.
export function generateStartTimeOptions(windows: AvailabilityWindow[]): string[] {
  const options: string[] = [];
  for (const w of windows) {
    const endMin = timeToMinutes(w.end);
    for (let t = timeToMinutes(w.start); t + MIN_BOOKING_HOURS * 60 <= endMin; t += DURATION_STEP_MINUTES) {
      options.push(minutesToTime(t));
    }
  }
  return options;
}

// 30-minute-step end-time ("Leave") options after `arriveTime`, bounded by
// the availability window containing it and by MAX_BOOKING_HOURS. Always
// starts at arriveTime + the minimum booking length.
export function generateEndTimeOptions(windows: AvailabilityWindow[], arriveTime: string): string[] {
  const arriveMin = timeToMinutes(arriveTime);
  const window = windows.find((w) => timeToMinutes(w.start) <= arriveMin && arriveMin < timeToMinutes(w.end));
  if (!window) return [];

  const latestEnd = Math.min(timeToMinutes(window.end), arriveMin + MAX_BOOKING_HOURS * 60);
  const options: string[] = [];
  for (let t = arriveMin + MIN_BOOKING_HOURS * 60; t <= latestEnd; t += DURATION_STEP_MINUTES) {
    options.push(minutesToTime(t));
  }
  return options;
}

export function isWithinWindows(windows: AvailabilityWindow[], startMin: number, endMin: number): boolean {
  return windows.some((w) => timeToMinutes(w.start) <= startMin && endMin <= timeToMinutes(w.end));
}

export type BookedRange = { startMin: number; endMin: number };

export function overlapsAny(ranges: BookedRange[], startMin: number, endMin: number): boolean {
  return ranges.some((r) => startMin < r.endMin && r.startMin < endMin);
}

// Converts an existing booking's absolute start/end into same-day minute
// offsets *if* it falls on the given IST calendar date, else null. Bookings
// are assumed not to span across midnight (availability windows don't).
export function bookingToDayRange(
  booking: { start_at: string; end_at: string },
  dateKey: string,
): BookedRange | null {
  const startParts = getISTParts(new Date(booking.start_at));
  const key = dateKeyOf(startParts.year, startParts.month, startParts.day);
  if (key !== dateKey) return null;

  const endParts = getISTParts(new Date(booking.end_at));
  return {
    startMin: startParts.hour * 60 + startParts.minute,
    endMin: endParts.hour * 60 + endParts.minute,
  };
}

// Converts a wall-clock IST date+time into the correct absolute instant.
// India has a fixed UTC+5:30 offset year-round (no DST), so this is exact.
export function istWallTimeToDate(dateKey: string, time: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - (5 * 60 + 30) * 60 * 1000;
  return new Date(utcMs);
}

export function vehicleOptionsFor(spotVehicleTypes: VehicleType[]): VehicleType[] {
  return spotVehicleTypes;
}

export const FREE_CANCELLATION_WINDOW_HOURS = 2;

export function isEligibleForFreeCancellation(startAtIso: string, now: Date = new Date()): boolean {
  const startMs = new Date(startAtIso).getTime();
  return startMs - now.getTime() >= FREE_CANCELLATION_WINDOW_HOURS * 60 * 60 * 1000;
}

export type DayOption = {
  dateKey: string;
  dayOfWeek: number;
  label: string;
  weekday: string;
  available: boolean;
};

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// The next 30 days starting today, in IST, each flagged for whether the
// spot has any availability window on that day of the week.
export function buildNext30Days(availability: AvailabilityRow[], now: Date = new Date()): DayOption[] {
  const todayParts = getISTParts(now);
  const todayUtcMidnight = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);

  const days: DayOption[] = [];
  for (let i = 0; i < 30; i++) {
    const dayMs = todayUtcMidnight + i * 24 * 60 * 60 * 1000;
    const d = new Date(dayMs);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const dayOfWeek = d.getUTCDay();

    days.push({
      dateKey: dateKeyOf(year, month, day),
      dayOfWeek,
      label: `${day} ${d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}`,
      weekday: i === 0 ? "Today" : SHORT_WEEKDAY_NAMES[dayOfWeek],
      available: hasAvailabilityOnDay(availability, dayOfWeek),
    });
  }
  return days;
}

export function weekdayNameFor(dayOfWeek: number): string {
  return WEEKDAY_NAMES[dayOfWeek] ?? "that day";
}

export function findFirstAvailableSlot(
  windows: AvailabilityWindow[],
  bookedRanges: BookedRange[],
  durationMinutes: number,
  minStartMinutes = 0,
): { start: string; end: string } | null {
  for (const w of windows) {
    const wStart = timeToMinutes(w.start);
    const wEnd = timeToMinutes(w.end);
    for (let t = wStart; t + durationMinutes <= wEnd; t += DURATION_STEP_MINUTES) {
      if (t < minStartMinutes) continue;
      if (!overlapsAny(bookedRanges, t, t + durationMinutes)) {
        return { start: minutesToTime(t), end: minutesToTime(t + durationMinutes) };
      }
    }
  }
  return null;
}

// Returns "now" as IST minutes-of-day if `dateKey` is today in IST, else
// null (so callers can skip past start times only on the current day).
export function nowMinutesIfToday(dateKey: string, now: Date = new Date()): number | null {
  const parts = getISTParts(now);
  if (dateKeyOf(parts.year, parts.month, parts.day) !== dateKey) return null;
  return parts.hour * 60 + parts.minute;
}

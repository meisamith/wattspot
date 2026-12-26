// A painted weekly availability grid — each entry is "{day}-{hour}" (hour is
// the 24h start of a 1-hour block, e.g. "0-9" = Sunday 9-10am). Hour
// resolution (not 30-min) keeps the grid paintable on a 390px phone.
// Converted to/from the `availability` table's {day_of_week, start_time,
// end_time} rows, which already support multiple windows per day — so this
// is purely a client-side authoring shape, no schema or read-path changes.

export function hourKey(day: number, hour: number): string {
  return `${day}-${hour}`;
}

export function parseHourKey(key: string): { day: number; hour: number } {
  const [day, hour] = key.split("-").map(Number);
  return { day, hour };
}

function formatHourBoundary(hour: number): string {
  if (hour >= 24) return "23:59";
  return `${String(hour).padStart(2, "0")}:00`;
}

export type AvailabilityWindowRow = { day_of_week: number; start_time: string; end_time: string };

/** Run-length-encodes painted hours into the fewest contiguous windows per day. */
export function hoursToWindows(hours: string[]): AvailabilityWindowRow[] {
  const byDay = new Map<number, number[]>();
  for (const key of hours) {
    const { day, hour } = parseHourKey(key);
    if (Number.isNaN(day) || Number.isNaN(hour)) continue;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(hour);
  }

  const rows: AvailabilityWindowRow[] = [];
  for (const [day, hoursList] of byDay) {
    const sorted = [...new Set(hoursList)].sort((a, b) => a - b);
    let rangeStart = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i <= sorted.length; i++) {
      const h = sorted[i];
      if (h === prev + 1) {
        prev = h;
        continue;
      }
      rows.push({ day_of_week: day, start_time: formatHourBoundary(rangeStart), end_time: formatHourBoundary(prev + 1) });
      rangeStart = h;
      prev = h;
    }
  }
  return rows;
}

/** Expands stored windows back into painted hour keys (for editing an existing spot). */
export function windowsToHours(availability: { day_of_week: number; start_time: string; end_time: string }[]): string[] {
  const keys: string[] = [];
  for (const w of availability) {
    const startHour = Number(w.start_time.slice(0, 2));
    const endHourRaw = Number(w.end_time.slice(0, 2));
    const endMinute = Number(w.end_time.slice(3, 5));
    const endHour = endMinute > 0 ? endHourRaw + 1 : endHourRaw;
    for (let h = startHour; h < endHour; h++) keys.push(hourKey(w.day_of_week, h));
  }
  return keys;
}

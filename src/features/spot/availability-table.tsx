import { DAY_LABELS } from "@/lib/spot-options";
import { formatTime12h } from "@/lib/time-format";
import type { AvailabilityRow } from "@/types/database";

export function SpotAvailabilityTable({ availability }: { availability: AvailabilityRow[] }) {
  const byDay = new Map(availability.map((a) => [a.day_of_week, a]));

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">Weekly availability</h2>
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <tbody>
            {DAY_LABELS.map((day) => {
              const slot = byDay.get(day.value);
              return (
                <tr key={day.value} className="border-b border-border last:border-0">
                  <th scope="row" className="w-32 px-4 py-2.5 text-left font-medium text-foreground">
                    {day.long}
                  </th>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {slot ? `${formatTime12h(slot.start_time.slice(0, 5))} – ${formatTime12h(slot.end_time.slice(0, 5))}` : "Not available"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

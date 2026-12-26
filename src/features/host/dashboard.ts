import { getISTDateKey, getISTParts, MONTH_LABELS } from "@/lib/datetime";
import type { HostBookingRow } from "@/features/booking/queries";
import type { SpotRow } from "@/types/database";

const PAYABLE_STATUSES = new Set(["confirmed", "completed"]);

export type HostStats = {
  totalEarnings: number;
  thisMonthEarnings: number;
  upcomingCount: number;
  avgRating: number | null;
};

export function computeHostStats(bookings: HostBookingRow[], spots: SpotRow[], now = new Date()): HostStats {
  const nowParts = getISTParts(now);
  let totalEarnings = 0;
  let thisMonthEarnings = 0;
  let upcomingCount = 0;

  for (const b of bookings) {
    if (PAYABLE_STATUSES.has(b.status)) {
      totalEarnings += b.host_payout;
      const parts = getISTParts(new Date(b.start_at));
      if (parts.year === nowParts.year && parts.month === nowParts.month) {
        thisMonthEarnings += b.host_payout;
      }
    }
    if (b.status === "confirmed" && new Date(b.start_at).getTime() > now.getTime()) {
      upcomingCount += 1;
    }
  }

  const ratedSpots = spots.filter((s) => s.review_count > 0);
  const totalReviews = ratedSpots.reduce((sum, s) => sum + s.review_count, 0);
  const avgRating =
    totalReviews > 0
      ? ratedSpots.reduce((sum, s) => sum + s.avg_rating * s.review_count, 0) / totalReviews
      : null;

  return { totalEarnings, thisMonthEarnings, upcomingCount, avgRating };
}

export type EarningsPoint = { dateKey: string; label: string; amount: number };

// MONTH_LABELS (from lib/datetime) is spelled out manually — never
// `toLocaleDateString` — so the label is byte-for-byte identical between the
// server render and the client hydration. ICU data for a day+month-only
// skeleton can differ between Node and the browser (e.g. a narrow no-break
// space vs a regular one), which trips React's hydration mismatch check even
// though the underlying date is the same.

// Daily host_payout totals for the last `days` days (including today), oldest first.
export function buildEarningsSeries(
  bookings: HostBookingRow[],
  days = 30,
  now = new Date(),
): EarningsPoint[] {
  const byDay = new Map<string, number>();
  for (const b of bookings) {
    if (!PAYABLE_STATUSES.has(b.status)) continue;
    const key = getISTDateKey(new Date(b.start_at));
    byDay.set(key, (byDay.get(key) ?? 0) + b.host_payout);
  }

  const nowParts = getISTParts(now);
  const todayUtcMidnight = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);

  const points: EarningsPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(todayUtcMidnight - i * 24 * 60 * 60 * 1000);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    points.push({
      dateKey: key,
      label: `${day} ${MONTH_LABELS[month - 1]}`,
      amount: byDay.get(key) ?? 0,
    });
  }
  return points;
}

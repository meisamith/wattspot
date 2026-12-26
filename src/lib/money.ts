// All money math happens in integer paise so rounding only ever happens
// once, at the point rupees are first converted to paise. Never do
// arithmetic directly on rupee floats — convert to paise, compute, then
// convert back for display/storage.

export const PLATFORM_FEE_RATE = 0.15;

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export type BookingPriceBreakdown = {
  subtotalPaise: number;
  platformFeePaise: number;
  totalPaise: number;
  hostPayoutPaise: number;
  subtotal: number;
  platformFee: number;
  total: number;
  hostPayout: number;
};

// The driver pays `total` (== subtotal); WattSpot's cut is deducted from
// what the host is paid out, not added on top for the driver.
export function computeBookingPrice(pricePerHourRupees: number, hours: number): BookingPriceBreakdown {
  const subtotalPaise = Math.round(rupeesToPaise(pricePerHourRupees) * hours);
  const platformFeePaise = Math.round(subtotalPaise * PLATFORM_FEE_RATE);
  const totalPaise = subtotalPaise;
  const hostPayoutPaise = subtotalPaise - platformFeePaise;

  return {
    subtotalPaise,
    platformFeePaise,
    totalPaise,
    hostPayoutPaise,
    subtotal: paiseToRupees(subtotalPaise),
    platformFee: paiseToRupees(platformFeePaise),
    total: paiseToRupees(totalPaise),
    hostPayout: paiseToRupees(hostPayoutPaise),
  };
}

export function formatRupees(rupees: number): string {
  return rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

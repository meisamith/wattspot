import { expect, type Page } from "@playwright/test";

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  // Not getByLabel("Password") — the show/hide toggle button inside the
  // same field shares the accessible name, making that locator ambiguous.
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/", { timeout: 10_000 });
}

/**
 * Finds the first real spot on /explore, opens it, picks an available date
 * and the first open arrive/leave slot, and reserves it — landing on
 * /checkout/[bookingId] with the booking still "pending" (unpaid). Shared
 * by the booking+payment and cancel smoke tests, which both need a fresh
 * pending booking to act on.
 *
 * Requires at least one seeded, bookable demo spot (`npm run seed`).
 */
export async function reserveFirstAvailableSpot(page: Page): Promise<string> {
  await page.goto("/explore");
  const firstCard = page.locator("a[data-spot-id]").first();
  await expect(firstCard, "no spots found on /explore — run `npm run seed` first").toBeVisible({
    timeout: 15_000,
  });
  await firstCard.click();

  await expect(page).toHaveURL(/\/spots\/[\w-]+/);

  // Pick a random available (non-disabled) date, preferring a future day
  // over "today" — the date row is the sibling right after the "Date"
  // label. Two reasons to avoid "today": this helper runs twice in the
  // same suite (booking-payment + cancel) against the same real seeded
  // spot, so always picking the same day would collide; and "today"'s
  // earliest time slot can be valid when the page renders but stale by the
  // time the server processes the reservation a moment later, since it's
  // right on the now/future boundary — any slot on a later day has no such
  // race. The first date button is always "today" (see buildNext30Days).
  const dateRow = page.getByText("Date", { exact: true }).locator("xpath=..");
  const availableDates = dateRow.locator("button:not([disabled])");
  await expect(availableDates.first(), "no available date found in the next 30 days for this spot").toBeVisible({
    timeout: 10_000,
  });
  const dateCount = await availableDates.count();
  const pickFrom = dateCount > 1 ? 1 : 0;
  const index = pickFrom + Math.floor(Math.random() * (dateCount - pickFrom));
  await availableDates.nth(index).click();

  const arriveOption = page
    .locator('[role="listbox"][aria-label="Arrival time"] [role="option"]:not([aria-disabled])')
    .first();
  await expect(arriveOption).toBeVisible({ timeout: 10_000 });
  await arriveOption.click();

  const leaveOption = page
    .locator('[role="listbox"][aria-label="Departure time"] [role="option"]:not([aria-disabled])')
    .first();
  await expect(leaveOption).toBeVisible({ timeout: 10_000 });
  await leaveOption.click();

  // A vehicle type may need picking if the account has no saved vehicle yet.
  const vehicleChip = page.getByRole("button", { name: /^(2-wheeler|4-wheeler)$/ }).first();
  if (await vehicleChip.isVisible().catch(() => false)) {
    await vehicleChip.click();
  }

  await page.getByRole("button", { name: "Reserve" }).click();
  await expect(page).toHaveURL(/\/checkout\/[\w-]+/, { timeout: 10_000 });

  const match = page.url().match(/\/checkout\/([\w-]+)/);
  if (!match) throw new Error("Expected to land on /checkout/[bookingId] after reserving");
  return match[1];
}

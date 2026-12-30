import { test, expect } from "@playwright/test";
import { E2E_TEST_EMAIL, E2E_TEST_PASSWORD } from "../setup/global-setup";
import { login, reserveFirstAvailableSpot } from "./helpers";

test.describe("cancel booking", () => {
  test("a pending booking can be cancelled from /bookings", async ({ page }) => {
    await login(page, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);
    const bookingId = await reserveFirstAvailableSpot(page);

    await page.goto("/bookings");
    const card = page.getByTestId(`booking-card-${bookingId}`);
    await expect(card).toBeVisible({ timeout: 10_000 });

    await card.getByRole("button", { name: "Cancel" }).click();

    // Destructive confirm is a press-and-hold button; its documented
    // keyboard fallback is two Enter presses within 600ms, which is both
    // more reliable in CI than timing a real hold gesture and exercises
    // the same accessible path keyboard/screen-reader users rely on. Not
    // scoped to `card` — Radix's Popover renders its content in a portal
    // at the end of <body>, not as a DOM descendant of the card that
    // triggered it.
    const confirmButton = page.getByRole("button", { name: "Hold to cancel booking" });
    await expect(confirmButton).toBeVisible({ timeout: 5_000 });
    await confirmButton.focus();
    await confirmButton.press("Enter");
    await confirmButton.press("Enter");

    await expect(page.getByText(/booking cancelled/i)).toBeVisible({ timeout: 10_000 });
    await page.getByRole("tab", { name: /cancelled/i }).click();
    await expect(page.getByTestId(`booking-card-${bookingId}`)).toBeVisible({ timeout: 10_000 });
  });
});

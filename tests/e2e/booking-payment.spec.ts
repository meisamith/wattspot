import { createClient } from "@supabase/supabase-js";
import { test, expect } from "@playwright/test";
import { E2E_TEST_EMAIL, E2E_TEST_PASSWORD } from "../setup/global-setup";
import { login, reserveFirstAvailableSpot } from "./helpers";
import type { Database } from "../../src/types/database";

test.describe("booking and payment", () => {
  test("reserving a spot and starting payment reaches Razorpay checkout", async ({ page }) => {
    await login(page, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);
    const bookingId = await reserveFirstAvailableSpot(page);
    expect(bookingId).toBeTruthy();

    try {
      // Checkout page: our own price breakdown + the real "Pay" button.
      await expect(page.getByRole("button", { name: /^Pay ₹/ })).toBeVisible({ timeout: 10_000 });
      await page.getByRole("button", { name: /^Pay ₹/ }).click();

      // This calls our own /api/razorpay/order (a real server round-trip —
      // proves order creation, pricing and signing all work), then opens
      // the actual Razorpay checkout iframe. We stop right there: the
      // iframe appearing is proof the whole integration up to the payment
      // gateway works, and we never touch Razorpay's own UI or complete a
      // payment.
      const razorpayFrame = page.frameLocator('iframe[src*="razorpay"]').first();
      await expect(razorpayFrame.locator("body")).toBeVisible({ timeout: 15_000 });
    } finally {
      // This hits the real configured Supabase project — release the slot
      // this test held immediately rather than leaving it as an unpaid
      // hold for 10 minutes (the app's own maintenance endpoint only
      // expires holds older than that, so it can't clean this up right
      // away).
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (url && serviceRoleKey) {
        const admin = createClient<Database>(url, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        await admin.from("bookings").delete().eq("id", bookingId).eq("status", "pending");
      }
    }
  });
});

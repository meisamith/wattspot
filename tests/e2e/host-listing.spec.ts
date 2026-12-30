import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { test, expect } from "@playwright/test";
import { E2E_TEST_EMAIL, E2E_TEST_PASSWORD } from "../setup/global-setup";
import { login } from "./helpers";
import type { Database } from "../../src/types/database";

test.describe("host listing", () => {
  test("publishing a new spot through the wizard works end-to-end", async ({ page }) => {
    let publishedSpotId: string | null = null;

    await login(page, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);

    await page.goto("/host/new");

    // A leftover local draft from a previous run shows a resume dialog —
    // discard it so the wizard starts clean.
    const startOver = page.getByRole("button", { name: "Start over" });
    if (await startOver.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await startOver.click();
    }

    const title = `E2E test spot ${Date.now()}`;

    try {
      // Step 1: category
      await page.getByRole("button", { name: "Parking only" }).click();
      await page.getByRole("button", { name: "Next" }).click();

      // Step 2: location — a map click sets lat/lng without depending on
      // the external geocoder.
      await page.getByLabel("Title").fill(title);
      await page.locator(".leaflet-container").click({ position: { x: 150, y: 100 } });
      await page.getByLabel("Area / locality").fill("Jayalakshmipuram");
      await page.getByLabel("City").fill("Mysuru");
      await page.getByRole("button", { name: "Next" }).click();

      // Step 3: details
      await page.getByRole("button", { name: "2-wheeler" }).click();
      // Scoped to the "Covered or open?" field — "Covered" is also a
      // separate amenity chip further down the same step.
      const coveredField = page.getByText("Covered or open?").locator("xpath=..");
      await coveredField.getByRole("button", { name: "Covered", exact: true }).click();
      await page.getByLabel("How many vehicles can park?").fill("2");
      await page.getByRole("button", { name: "Next" }).click();

      // Step 4: price
      await page.getByLabel("Price per hour").fill("30");
      await page.getByRole("button", { name: "Next" }).click();

      // Step 5: availability
      await page.getByRole("button", { name: "24/7" }).click();
      await page.getByRole("button", { name: "Next" }).click();

      // Step 6: photos — a real upload to Supabase Storage, so give it room.
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(path.join(__dirname, "../fixtures/sample-spot.jpg"));
      const nextButton = page.getByRole("button", { name: "Next" });
      await expect(nextButton).toBeEnabled({ timeout: 20_000 });
      await nextButton.click();

      // Step 7: review + publish
      await page.getByRole("button", { name: "Publish listing" }).click();
      await expect(page.getByText(/listed|published|your spot is live/i)).toBeVisible({ timeout: 15_000 });

      const viewListingLink = page.getByRole("link", { name: "View your listing" });
      const href = await viewListingLink.getAttribute("href");
      publishedSpotId = href?.match(/\/host\/spots\/([\w-]+)\/edit/)?.[1] ?? null;

      await page.goto("/host/spots");
      await expect(page.getByText(title)).toBeVisible({ timeout: 10_000 });
    } finally {
      // This hits the real configured Supabase project, not a sandboxed
      // test DB — clean up the spot this test created so repeated runs
      // don't leave permanent clutter in /explore.
      if (publishedSpotId) {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (url && serviceRoleKey) {
          const admin = createClient<Database>(url, serviceRoleKey, {
            auth: { autoRefreshToken: false, persistSession: false },
          });
          await admin.from("spots").delete().eq("id", publishedSpotId);
        }
      }
    }
  });
});

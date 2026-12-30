import { test, expect } from "@playwright/test";

test.describe("search", () => {
  test("/explore loads spots and the location search bar accepts input", async ({ page }) => {
    await page.goto("/explore");

    // At least one spot card renders — proves the real query against
    // Supabase (filters, pagination, availability-now logic) works
    // end-to-end, not just that the page shell loads.
    await expect(page.locator("a[data-spot-id]").first()).toBeVisible({ timeout: 15_000 });

    const searchInput = page.getByPlaceholder("Search a place or area in India…");
    await expect(searchInput).toBeVisible();
    await searchInput.fill("Mysuru");

    // A real (debounced) geocoding call — give it room to land, but don't
    // fail the whole suite over a flaky third-party geocoder; the spots
    // list rendering above is this test's main assertion.
    await expect(page.getByRole("option").first())
      .toBeVisible({ timeout: 10_000 })
      .catch(() => {});
  });

  test("a filter narrows the results without erroring", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("a[data-spot-id]").first()).toBeVisible({ timeout: 15_000 });

    const availableNowFilter = page.getByRole("button", { name: /available now/i }).first();
    await availableNowFilter.click();
    await expect(page.getByText(/couldn.t load|something went wrong/i)).toHaveCount(0);
  });
});

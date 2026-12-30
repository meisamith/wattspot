import { test, expect } from "@playwright/test";
import { E2E_TEST_EMAIL, E2E_TEST_PASSWORD, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from "../setup/global-setup";
import { login } from "./helpers";

test.describe("admin access", () => {
  test("an admin account can reach the admin dashboard", async ({ page }) => {
    await login(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/users|bookings|spots/i).first()).toBeVisible();
  });

  test("a non-admin account is blocked from the admin dashboard", async ({ page }) => {
    await login(page, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);
    await page.goto("/admin");
    // The admin page calls notFound() for a signed-in non-admin, rendering
    // the app's 404 boundary instead of the dashboard — proves the access
    // control is server-side, not just a hidden nav link.
    await expect(page.getByText("Page not found")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("heading", { name: "Admin" })).toHaveCount(0);
  });
});

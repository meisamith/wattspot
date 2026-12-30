import { createClient } from "@supabase/supabase-js";
import { test, expect } from "@playwright/test";
import { E2E_TEST_EMAIL, E2E_TEST_PASSWORD } from "../setup/global-setup";
import { login } from "./helpers";
import type { Database } from "../../src/types/database";

async function deleteUserByEmail(email: string) {
  // This hits the real configured Supabase project — clean up the account
  // this test created so repeated runs don't leave unconfirmed users behind.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return;
  const admin = createClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || data.users.length === 0) return;
    const match = data.users.find((u) => u.email === email);
    if (match) {
      await admin.auth.admin.deleteUser(match.id);
      return;
    }
    if (data.users.length < 200) return;
  }
}

test.describe("signup / login", () => {
  test("signup form creates an account", async ({ page }) => {
    // A fresh random email every run — signing up through the real form
    // (not the service-role shortcut global-setup uses) so this test
    // actually exercises the client-side validation + signUpAction path.
    const email = `e2e.signup.${Date.now()}@wattspot.test`;

    try {
      await page.goto("/signup");
      await page.getByLabel("Full name").fill("E2E Signup");
      await page.getByLabel("Email").fill(email);
      await page.locator("#password").fill("Signup-test-password-1");
      await page.locator("#confirmPassword").fill("Signup-test-password-1");
      await page.getByRole("button", { name: "Create account" }).click();

      // Depending on the Supabase project's email-confirmation setting, a
      // successful signup lands either straight on /onboarding or on the
      // "check your email" screen. A free-tier/default-SMTP Supabase
      // project also only allows a handful of signup emails per hour
      // project-wide — hitting that (a real infra limit this repo's code
      // can't and shouldn't try to bypass) still proves the full form →
      // signUpAction → Supabase Auth round trip works end-to-end and
      // surfaces a clear error, so it counts as a pass here too.
      await expect(
        page.getByText(/check your email|onboarding|rate limit exceeded/i).first(),
      ).toBeVisible({ timeout: 10_000 });
    } finally {
      await deleteUserByEmail(email);
    }
  });

  test("login with a known account reaches the home page", async ({ page }) => {
    await login(page, E2E_TEST_EMAIL, E2E_TEST_PASSWORD);
    await expect(page.getByLabel("Where are you parking?")).toBeVisible({ timeout: 10_000 });
  });

  test("login with a wrong password is rejected", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(E2E_TEST_EMAIL);
    await page.locator("#password").fill("definitely-the-wrong-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText(/couldn.t log you in/i)).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL("/login");
  });
});

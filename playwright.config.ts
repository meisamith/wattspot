import { defineConfig, devices } from "@playwright/test";

// Smoke tests only run meaningfully against a production build: the CSP
// blocks `eval()` (see next.config.ts), which breaks `next dev`'s React
// Refresh client and leaves the page half-hydrated. `npm run test:e2e`
// builds first; set PLAYWRIGHT_SKIP_BUILD=1 to reuse a server you already
// started yourself (e.g. during local iteration) instead of rebuilding.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : "line",
  globalSetup: "./tests/setup/global-setup.ts",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_SKIP_BUILD
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
      },
});

import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "./tests/e2e", timeout: 45_000, expect: { timeout: 8_000 }, fullyParallel: false, workers: 1, retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    // Shop specs run first on a pristine seed; the admin suite edits shared data, so it goes last.
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }, testIgnore: /admin\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /admin\.spec/, dependencies: ["desktop"] },
    { name: "admin", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }, testMatch: /admin\.spec/, dependencies: ["mobile"] },
  ],
  webServer: {
    command: `npx tsx scripts/e2e-prepare.ts && npx next dev -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI, timeout: 120_000,
    env: { DATABASE_URL: "file:./data/e2e.db", SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret-e2e-secret", PAYSTACK_SECRET_KEY: "", CLOUDINARY_CLOUD_NAME: "", ADMIN_PASSWORD_HASH: "", NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
  },
});

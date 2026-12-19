// End-to-end UX checks (spec 004, "Stage 1" of the testing protocol).
//
//   npm run test:e2e         # local: installed Google Chrome emulating an iPhone
//   CI=1 npm run test:e2e    # CI: real WebKit (Safari's engine) + Chromium
//
// Locally we drive the installed Chrome because current Playwright no longer
// supports its own WebKit build on older macOS (e.g. macOS 12). GitHub CI runs
// on Linux, where WebKit is supported, so Safari-engine coverage happens there.

import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const isCI = Boolean(process.env.CI);

const shared = {
  locale: "en-US",
  timezoneId: "Pacific/Honolulu",
  serviceWorkers: "block", // test the app itself, not a cached copy
};

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}/`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node scripts/serve.mjs`,
    env: { PORT: String(PORT), QUIET: "1" },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !isCI,
  },
  projects: isCI
    ? [
        { name: "iphone-webkit", use: { ...devices["iPhone 13"], ...shared } },
        { name: "android-chromium", use: { ...devices["Pixel 7"], ...shared } },
      ]
    : [
        {
          name: "iphone-chrome",
          use: { ...devices["iPhone 13"], ...shared, browserName: "chromium", channel: "chrome" },
        },
      ],
});

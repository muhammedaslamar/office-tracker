import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const LAST = "invite-code.spec.ts";
const FOLDER = ".data/e2e";

/** The tests use a real build of the app, a new local database and made-up people. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    /* The Chrome of the computer, each time with a new empty profile. */
    channel: "chrome",
    baseURL: `http://localhost:${PORT}`,
    timezoneId: "Asia/Dubai",
    locale: "en-GB",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", testIgnore: LAST, use: { ...devices["Pixel 7"] } },
    {
      name: "desktop",
      testIgnore: LAST,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    /* It changes the invite code, so nobody can sign up with the old one after it. */
    {
      name: "last",
      testMatch: LAST,
      dependencies: ["phone", "desktop"],
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `rm -rf ${FOLDER} ${FOLDER}.lock && npm run demo:seed && npm run start -- -p ${PORT} -H 127.0.0.1`,
    url: `http://localhost:${PORT}/login`,
    /* It is 9:41 am on Wednesday 17 June 2026 in Dubai when the server starts. */
    env: { LOCAL_DATABASE: FOLDER, TEST_NOW: "2026-06-17T05:41:00Z" },
    timeout: 60_000,
  },
});

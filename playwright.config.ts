import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3210);

// needs npm run build first
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /layout/ },
  ],
  webServer: {
    command: `npm run start -- -p ${port}`, port, reuseExistingServer: !process.env.CI,
    // no key = keyword mode, so tests are free
    env: { ANTHROPIC_API_KEY: "" },
  },
});

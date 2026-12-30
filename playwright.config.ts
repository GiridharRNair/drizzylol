import { defineConfig, devices } from "@playwright/test";

const SITE_URL = "http://localhost:3100";

export default defineConfig({
    testDir: "./tests/browser",
    forbidOnly: !!process.env.CI,
    timeout: 60_000,
    expect: { timeout: 15_000 },
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI
        ? [["github"], ["html", { open: "never" }]]
        : "list",
    use: {
        baseURL: SITE_URL,
        trace: "retain-on-failure",
    },
    projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
    webServer: {
        command: "npm run build && npm start -- -l 3100 -L --no-port-switching",
        url: SITE_URL,
        timeout: 180_000,
    },
});

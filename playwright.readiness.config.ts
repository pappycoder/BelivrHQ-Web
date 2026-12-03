import { defineConfig } from "@playwright/test";
const baseURL = process.env.READINESS_BASE_URL ?? "http://127.0.0.1:3107";
if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(baseURL).hostname)) throw new Error("Run readiness checks against a local build, not a hosted deployment.");
export default defineConfig({
  testDir: "./test/browser", testMatch: "public-readiness.audit.ts", timeout: 90000, workers: 1,
  use: { baseURL, serviceWorkers: "block", reducedMotion: "reduce", trace: "retain-on-failure" },
  outputDir: "test-results/readiness",
  ...(!process.env.READINESS_BASE_URL ? { webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3107", url: `${baseURL}/offline`, timeout: 60000, reuseExistingServer: false } } : {}),
});

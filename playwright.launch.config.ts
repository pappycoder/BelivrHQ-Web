// Playwright stays pinned to 1.63.0: Linux WebKit r2370 stalls on glass blur layers.
// Keep normal pointer checks and styles; retest before lifting the pin.
// https://github.com/microsoft/playwright/issues/43426
import { defineConfig } from "@playwright/test";
const suites = /(?:email-verification|billing-card-support|security-headers|read-only-access|offline-hidden|auth-onboarding|glass-disclosures|sermon-media|progressive-subscription|subscription-currency|marketing-landing|legal-pages|cookie-preferences|home-preloader|acquisition)\.e2e\.ts|public-readiness\.audit\.ts/;
export default defineConfig({
  testDir: "./test/browser", testMatch: suites, timeout: 60000, workers: 2,
  use: { baseURL: "http://127.0.0.1:3107", serviceWorkers: "block", trace: "retain-on-failure" },
  projects: [ { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit-mobile", timeout: 120000, testMatch: /(?:email-verification|acquisition|home-preloader|glass-disclosures|sermon-media|subscription-currency)\.e2e\.ts/, use: { browserName: "webkit", launchOptions: process.env.BELIVRHQ_WEBKIT_EXECUTABLE ? { executablePath: process.env.BELIVRHQ_WEBKIT_EXECUTABLE } : {}, viewport: { width: 390, height: 844 } } } ],
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3107", url: "http://127.0.0.1:3107/offline", timeout: 60000, reuseExistingServer: false,
    env: { API_URL: "http://127.0.0.1:9/api/v1", NEXT_PUBLIC_API_URL: "http://127.0.0.1:9/api/v1" } },
});

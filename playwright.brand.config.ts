import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testMatch: "brand-identity.e2e.ts",
  use: { ...base.use, serviceWorkers: "block" },
});

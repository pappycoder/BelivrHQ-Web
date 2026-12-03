import { afterEach, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { auditPerformance } from "../../scripts/audit-performance.mjs";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "belivr-budget-")); roots.push(root);
  mkdirSync(join(root, "src/assets/fonts"), { recursive: true });
  mkdirSync(join(root, ".next/static/chunks"), { recursive: true });
  // Minimal headers exercise the budget policy; real font validity/parity is
  // checked separately against the checked-in converted files and TTF masters.
  for (const name of ["inter", "inter-tight", "fraunces"]) writeFileSync(join(root, `src/assets/fonts/${name}.woff2`), "wOF2fixture");
  writeFileSync(join(root, ".next/static/chunks/shared.js"), "console.log('fixture')");
  const pages = Object.fromEntries(["/layout", "/page", "/help/layout", "/help/page", "/(auth)/layout", "/(auth)/login/page"].map(entry => [entry, ["static/chunks/shared.js"]]));
  writeFileSync(join(root, ".next/app-build-manifest.json"), JSON.stringify({ pages }));
  return root;
}
it("deduplicates shared scripts per route and reports a small build", () => {
  const result = auditPerformance(fixture());
  expect(result.passed).toBe(true);
  expect(result.bundles.every(bundle => bundle.chunks === 1)).toBe(true);
});
it("fails the font budget instead of silently accepting oversized assets", () => {
  const root = fixture(); const bytes = Buffer.alloc(800_001); bytes.write("wOF2");
  writeFileSync(join(root, "src/assets/fonts/inter.woff2"), bytes);
  expect(auditPerformance(root).passed).toBe(false);
});
it("fails when a public JavaScript bundle grows past its budget", () => {
  const root = fixture(); writeFileSync(join(root, ".next/static/chunks/shared.js"), randomBytes(400_000));
  expect(auditPerformance(root).bundles.find(bundle => bundle.route === "/")?.passed).toBe(false);
});
it("refuses missing build entries rather than reporting a misleading zero-byte pass", () => {
  const root = fixture(); writeFileSync(join(root, ".next/app-build-manifest.json"), '{"pages":{}}');
  expect(() => auditPerformance(root)).toThrow("Missing built entries");
});

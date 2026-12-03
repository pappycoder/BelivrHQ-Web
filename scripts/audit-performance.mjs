import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

/** Local artifact budgets, not a field Core Web Vitals score. No network calls. */
export function auditPerformance(root, dist = ".next") {
  const fontDirectory = path.join(root, "src/assets/fonts");
  const fonts = fs.readdirSync(fontDirectory).filter(file => file.endsWith(".woff2")).map(file => {
    const bytes = fs.readFileSync(path.join(fontDirectory, file));
    if (bytes.subarray(0, 4).toString() !== "wOF2") throw new Error(`Invalid WOFF2: ${file}`);
    return { file, bytes: bytes.length };
  });
  if (fonts.length < 3) throw new Error("Expected the three application font faces.");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, dist, "app-build-manifest.json"), "utf8"));
  const pages = manifest.pages;
  const policies = [
    { route: "/", entries: ["/layout", "/page"], budget: 360_000 },
    { route: "/help", entries: ["/layout", "/help/layout", "/help/page"], budget: 440_000 },
    { route: "/login", entries: ["/layout", "/(auth)/layout", "/(auth)/login/page"], budget: 540_000 },
  ];
  const bundles = policies.map(({ route, entries, budget }) => {
    if (entries.some(entry => !Array.isArray(pages?.[entry]) || !pages[entry].length)) throw new Error(`Missing built entries for ${route}; run a production build first.`);
    const files = [...new Set(entries.flatMap(entry => pages[entry]))].filter(file => file.endsWith(".js"));
    let gzipBytes = 0;
    for (const file of files) {
      if (!file.startsWith("static/") || file.split("/").includes("..")) throw new Error("Invalid built asset path.");
      gzipBytes += gzipSync(fs.readFileSync(path.join(root, dist, file))).length;
    }
    return { route, chunks: files.length, gzipBytes, budget, passed: gzipBytes <= budget };
  });
  const fontBytes = fonts.reduce((sum, font) => sum + font.bytes, 0);
  return { passed: fontBytes <= 800_000 && bundles.every(bundle => bundle.passed), fonts, fontBytes, fontBudget: 800_000, bundles };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const result = auditPerformance(root, process.argv[2] ?? ".next");
    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

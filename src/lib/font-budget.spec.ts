import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

it("keeps the complete local font family within its static download budget", () => {
  const names = ["inter", "inter-tight", "fraunces"];
  const fonts = names.map(name => readFileSync(join(process.cwd(), "src/assets/fonts", `${name}-variable.woff2`)));
  for (const font of fonts) expect(font.subarray(0, 4).toString()).toBe("wOF2");
  expect(fonts.reduce((total, font) => total + font.length, 0)).toBeLessThanOrEqual(800_000);
});

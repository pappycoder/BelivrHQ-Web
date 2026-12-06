import { test, expect } from "@playwright/test";
import { detailDesignFixture } from "../fixtures/detail-design";

for (const width of [320, 1440])
  for (const theme of ["light", "dark"] as const) {
    test(`selected wordmark follows saved ${theme} theme at ${width}px`, async ({
      page,
      context,
    }, info) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({
        colorScheme: theme === "dark" ? "light" : "dark",
        reducedMotion: "reduce",
      });
      await context.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await context.route("https://**", (route) => route.abort());
      await context.route("**/api/session", (route) =>
        route.fulfill({ json: { hasSession: false } }),
      );
      await context.route("**/api/backend/**", (route) =>
        route.fulfill({ json: { success: true, data: {} } }),
      );
      for (const path of ["/", "/login", "/help"]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        const logos = page.locator('[data-brand-logo="full"] img:visible');
        await expect(logos.first()).toBeVisible();
        for (const image of await logos.all()) {
          await expect(image).toHaveAttribute(
            "src",
            `/brand/belivrhq-wordmark-${theme === "dark" ? "light" : "navy"}.svg`,
          );
          await expect(image).toHaveCSS("filter", "none");
          await expect
            .poll(() =>
              image.evaluate((el) => (el as HTMLImageElement).naturalWidth),
            )
            .toBeGreaterThan(0);
          const box = await image.boundingBox();
          expect(box!.width).toBeGreaterThan(100);
          expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: info.outputPath(
            `${path === "/" ? "landing" : path.slice(1)}-${theme}-${width}.png`,
          ),
          animations: "disabled",
        });
      }
    });
  }
for (const width of [390, 1440])
  for (const theme of ["light", "dark"] as const) {
    test(`workspace uses selected structural symbol in ${theme} at ${width}px`, async ({
      page,
      context,
    }, info) => {
      await detailDesignFixture(context);
      await context.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/people/members/member-a");
      await expect(page.locator("[data-detail-header]")).toBeVisible();
      const symbols = page.locator('[data-brand-logo="mark"] img:visible');
      await expect(symbols.first()).toBeVisible();
      for (const image of await symbols.all()) {
        await expect(image).toHaveAttribute(
          "src",
          `/brand/belivrhq-symbol-${theme === "dark" ? "light" : "navy"}.svg`,
        );
        await expect(image).toHaveCSS("filter", "none");
        const home = image.locator("xpath=ancestor::a[1]");
        await expect(home).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        for (const wrapper of await home.locator("span").all()) {
          await expect(wrapper).toHaveCSS(
            "background-color",
            "rgba(0, 0, 0, 0)",
          );
        }
        await expect
          .poll(() =>
            image.evaluate((el) => (el as HTMLImageElement).naturalWidth),
          )
          .toBeGreaterThan(0);
      }
      await page.screenshot({
        path: info.outputPath(`workspace-${theme}-${width}.png`),
        animations: "disabled",
      });
    });
  }

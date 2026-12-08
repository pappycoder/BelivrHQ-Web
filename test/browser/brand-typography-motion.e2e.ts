import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) for (const theme of ["light", "dark"]) {
  test(`${theme} brand typography and solid sliding cards at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(theme => { localStorage.setItem("theme", theme); }, theme);
    await page.route("**/api/session", route => route.fulfill({ json: { hasSession: false } }));
    await page.route("**/api/backend/**", route => route.fulfill({ status: 403, json: {} }));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-home-preloader]")).toHaveCount(0, { timeout: 8000 });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /light/);
    expect(await page.locator("body").evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/^inter[,\s]/);
    expect(await page.locator("h1").first().evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/^fraunces[,\s]/);
    const carousel = page.getByRole("region", { name: "Explore church features" });
    await carousel.evaluate(el => { el.scrollIntoView({ behavior: "instant", block: "center" }); (el as HTMLElement).focus({ preventScroll: true }); }); // Pause autoplay during intentional moves.
    await carousel.getByRole("button", { name: "Show People & care", exact: true }).dispatchEvent("click");
    await page.waitForTimeout(1200);
    for (const name of ["Attendance", "Giving & records", "Communication", "Teams & groups", "People & care"]) {
      const incoming = carousel.locator(`[aria-roledescription="slide"][aria-label^="${name},"]`);
      const before = await incoming.evaluate(el => ({ transform: getComputedStyle(el).transform, opacity: getComputedStyle(el).opacity }));
      expect(before.opacity).toBe("1");
      const control = carousel.getByRole("button", { name: `Show ${name}`, exact: true });
      await control.dispatchEvent("click");
      await expect(control).toHaveAttribute("aria-pressed", "true");
      expect(await incoming.evaluate(el => el.getAnimations().length)).toBeGreaterThan(0);
      const transforms: string[] = [];
      // Seek the actual CSS transitions deterministically. The local WPE
      // compositor can hold its real-time animation clock at the first frame.
      for (const time of [50, 180, 400, 700, 1000]) {
        const sample = await incoming.evaluate((el, time) => {
          for (const animation of el.getAnimations()) {
            animation.pause();
            animation.currentTime = time;
          }
          const style = getComputedStyle(el);
          const surface = getComputedStyle(el.querySelector("article")!);
          return { opacity: style.opacity, filter: style.filter, transform: style.transform, background: surface.backgroundColor, backdrop: surface.backdropFilter, duration: style.transitionDuration };
        }, time);
        expect(sample.opacity).toBe("1");
        expect(sample.duration).toContain("1.1s");
        expect(sample.filter).toBe("none");
        expect(sample.backdrop).toBe("none");
        expect(sample.background).not.toMatch(/rgba\([^)]*, 0\)|transparent/);
        transforms.push(sample.transform);
      }
      expect(new Set(transforms).size).toBeGreaterThan(1);
      await carousel.evaluate(root => {
        for (const slide of root.querySelectorAll('[aria-roledescription="slide"]'))
          for (const animation of slide.getAnimations()) animation.finish();
      });
      await expect.poll(() => incoming.evaluate(el => getComputedStyle(el).transform)).not.toBe(before.transform);
    }
    // A second sliding surface must also keep its foreground layers painted.
    await page.getByRole("tab", { name: "People & care", exact: true }).dispatchEvent("click");
    await expect(page.getByRole("tab", { name: "People & care", exact: true })).toHaveAttribute("aria-selected", "true");
    await page.waitForTimeout(100);
    const preview = page.locator('[class*="previewSlide"]').first();
    await expect(preview).toHaveCSS("opacity", "1");
    await expect(preview.locator('[class*="welcomeCard"]').first()).toHaveCSS("opacity", "1");
    await page.goto("/login");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator("h1").first().evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/^interTight[,\s]/);
  });
}

test("brand typography assets support the email and admin origins", async ({ request }) => {
  for (const font of ["inter", "inter-tight", "fraunces"]) {
    const response = await request.get(`/fonts/brand/${font}-variable.woff2`, { headers: { Origin: "https://admin.belivrhq.com" } });
    expect(response.ok()).toBe(true);
    expect(response.headers()["access-control-allow-origin"]).toBe("*");
    expect((await response.body()).subarray(0, 4).toString()).toBe("wOF2");
  }
});

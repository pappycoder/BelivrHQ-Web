import { expect, test, type BrowserContext, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

async function publicFixtures(context: BrowserContext) {
  await context.route("https://**", (route) => route.abort());
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: false } }),
  );
  await context.route("**/api/backend/**", (route) =>
    route.fulfill({ json: { success: true, data: {} } }),
  );
}
async function freezeIntro(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  // Decode the real local asset, but make playback deterministic for the timer assertions.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.resolve();
  });
}

for (const width of [390, 1440])
  for (const theme of ["light", "dark"] as const) {
    test(`home intro lasts three seconds in ${theme} at ${width}px`, async ({
      page,
      context,
    }) => {
      await publicFixtures(context);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({
        colorScheme: theme === "dark" ? "light" : "dark",
        reducedMotion: "no-preference",
      });
      await context.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await freezeIntro(page);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const intro = page.locator("[data-home-preloader]");
      await expect(intro).toHaveAttribute("data-enhanced", "true");
      await expect(intro).toHaveCSS("position", "fixed");
      expect(await intro.boundingBox()).toMatchObject({
        x: 0,
        y: 0,
        width,
        height: 900,
      });
      await expect(page.locator("[data-home-content]")).toHaveAttribute(
        "inert",
        "",
      );
      const video = intro.locator("video");
      await expect(video).toHaveAttribute(
        "src",
        theme === "dark"
          ? "/brand/motion/belivrhq-dark-reveal-1080p.mp4"
          : "/brand/motion/belivrhq-short-web-6s.mp4",
      );
      await expect
        .poll(() => video.evaluate((el) => (el as HTMLVideoElement).readyState))
        .toBeGreaterThan(0);
      const media = await video.evaluate((el) => {
        const video = el as HTMLVideoElement;
        return {
          duration: video.duration,
          rate: video.playbackRate,
          muted: video.muted,
          inline: video.playsInline,
        };
      });
      expect(media.duration / media.rate).toBeCloseTo(3, 1);
      expect(media.muted && media.inline).toBe(true);
      await page.clock.fastForward(2999);
      await expect(intro).toBeVisible();
      await page.clock.fastForward(1);
      await expect(intro).toHaveCount(0);
      await expect(page.locator("[data-home-content]")).not.toHaveAttribute(
        "inert",
        "",
      );
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "A little less admin.",
      );
      await page.clock.runFor(20);
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("outline-style", "none");
    });
  }

test("home intro can be skipped by button or Escape and restores focus", async ({
  page,
  context,
}) => {
  await publicFixtures(context);
  await freezeIntro(page);
  for (const method of ["button", "escape"]) {
    if (method === "escape") await page.evaluate(() => sessionStorage.removeItem("belivrhq:home-intro-seen"));
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const skip = page.getByRole("button", { name: "Skip intro" });
    await expect(skip).toBeFocused();
    if (method === "button") await skip.click();
    else await page.keyboard.press("Escape");
    await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
    await page.clock.runFor(20);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveCSS("outline-style", "solid");
    await expect(page.locator(":focus")).toHaveCSS("outline-width", "3px");
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  }
});

test("reduced motion bypasses the intro without downloading video", async ({
  page,
  context,
}) => {
  await publicFixtures(context);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const videos: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".mp4")) videos.push(r.url());
  });
  await page.goto("/");
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
  expect(videos).toEqual([]);
  await expect(
    page.getByRole("link", { name: "Bring your church together", exact: true }),
  ).toBeVisible();
  await page.goto("/help");
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
});

test("a failed animation immediately releases the home page", async ({
  page,
  context,
}) => {
  await publicFixtures(context);
  await freezeIntro(page);
  await context.route("**/brand/motion/*.mp4", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
  await expect(page.locator("[data-home-content]")).not.toHaveAttribute(
    "inert",
    "",
  );
});

test("a stalled animation cannot extend the three-second intro", async ({
  page,
  context,
}) => {
  await publicFixtures(context);
  await freezeIntro(page);
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await context.route("**/brand/motion/*.mp4", async (route) => {
    await held;
    await route.abort().catch(() => {});
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-home-preloader]")).toHaveAttribute(
      "data-enhanced",
      "true",
    );
    await page.clock.fastForward(3000);
    await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  } finally {
    release();
  }
});

test("home stays usable when JavaScript is disabled", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await publicFixtures(context);
    await page.goto("/");
    await expect(page.locator("[data-home-preloader]")).toHaveCSS("display", "none");
    await expect(page.locator("[data-home-preloader]")).toBeHidden({
      timeout: 5000,
    });
    await expect(page.locator("[data-home-content]")).not.toHaveAttribute(
      "inert",
      "",
    );
    await expect(
      page.getByRole("link", {
        name: "Bring your church together",
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("approved animation actually plays before revealing home", async ({
  page,
  context,
}, info) => {
  await publicFixtures(context);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const video = page.locator("[data-home-preloader] video");
  await expect
    .poll(() =>
      video.evaluate((el) => {
        const v = el as HTMLVideoElement;
        return !v.paused && v.currentTime > 0;
      }),
    )
    .toBe(true);
  await page.screenshot({ path: info.outputPath("home-intro-mobile.png") });
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0, {
    timeout: 4000,
  });
});


test("repeat homepage visits bypass the intro and its video request", async ({ page, context }) => {
  await publicFixtures(context);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await context.addInitScript(() => sessionStorage.setItem("belivrhq:home-intro-seen", "1"));
  const videos: string[] = [];
  page.on("request", r => { if (r.url().endsWith(".mp4")) videos.push(r.url()); });
  await page.goto("/");
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(videos).toEqual([]);
});

test("blocked session storage bypasses the intro", async ({ page, context }) => {
  await publicFixtures(context);
  await context.addInitScript(() => Object.defineProperty(window, "sessionStorage", { get() { throw new Error("blocked"); } }));
  await page.goto("/");
  await expect(page.locator("[data-home-preloader]")).toHaveCount(0);
  await expect(page.locator("[data-home-content]")).not.toHaveAttribute("inert", "");
});

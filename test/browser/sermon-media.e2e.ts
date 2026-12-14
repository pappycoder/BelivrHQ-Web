import fs from "node:fs";
import path from "node:path";
import { test, expect, type BrowserContext } from "@playwright/test";

function recording() {
  const bytes = Buffer.alloc(44 + 160000);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24);
  bytes.writeUInt32LE(16000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(160000, 40);
  return bytes;
}

async function fixture(
  context: BrowserContext,
  editing = false,
  options: {
    withRecordings?: boolean;
    isHq?: boolean;
    failVideoOnce?: boolean;
    failSaveOnce?: boolean;
  } = {},
) {
  const audio = {
    assetId: "audio-a",
    filename: "Sunday Message.wav",
    url: "http://localhost:3000/api/backend/media/files/audio-a",
    mimeType: "audio/wav",
    sizeBytes: 160044,
    folder: "sermons",
    permissions: "members",
    createdAt: "2026-10-25T09:00:00Z",
  };
  const video = {
    ...audio,
    assetId: "video-a",
    filename: "Sunday Message.mp4",
    url: "https://old-api.example/api/v1/media/files/video-a",
    mimeType: "video/mp4",
  };
  const withRecordings = options.withRecordings ?? !editing;
  const assets = withRecordings ? [audio, video] : [];
  let failedVideo = false,
    failedSave = false;
  const sermon = {
    sermonId: "sermon-a",
    churchId: "church-a",
    branchId: "branch-a",
    branchName: "Main Branch",
    title: "Sunday Message",
    tags: [],
    sermonDate: "2026-10-25T09:00:00Z",
    createdAt: "2026-10-25T09:00:00Z",
    updatedAt: "2026-10-25T09:00:00Z",
    audioUrl: withRecordings ? audio.url : undefined,
    videoUrl: withRecordings ? video.url : undefined,
  };
  const writes: { path: string; body: Record<string, unknown> }[] = [];
  const uploads: Record<string, unknown>[] = [];
  const grants = new Map<string, Record<string, unknown>>();
  const transferBytes: number[] = [];
  let releaseUpload!: () => void;
  const uploadGate = new Promise<void>((resolve) => {
    releaseUpload = resolve;
  });
  await context.addInitScript(() => {
    localStorage.setItem(
      "belivrhq-cookie-preferences",
      JSON.stringify({
        version: 1,
        support: false,
        diagnostics: false,
        analytics: false,
        savedAt: Date.now(),
      }),
    );
    const stored = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      return key.startsWith("belivrhq:tour:") ? "seen" : stored.call(this, key);
    };
  });
  await context.route("https://cdn.example.org/**", (route) =>
    route.fulfill({
      body: route.request().url().endsWith(".wav")
        ? recording()
        : fs.readFileSync(path.resolve("test/fixtures/sermon-playback.mp4")),
      contentType: route.request().url().endsWith(".wav")
        ? "audio/wav"
        : "video/mp4",
    }),
  );
  for (const host of [
    "www.youtube-nocookie.com",
    "player.vimeo.com",
    "w.soundcloud.com",
    "open.spotify.com",
    "embed.podcasts.apple.com",
    "www.mixcloud.com",
    "www.loom.com",
    "fast.wistia.net",
  ])
    await context.route(`https://${host}/**`, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Provider player fixture</title><button>Play</button>",
      }),
    );
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "recording-fixture",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({ body: "" }),
  );
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: true } }),
  );
  await context.route("https://storage.example/**", async (route) => {
    const headers = {
      "Access-Control-Allow-Origin": "http://127.0.0.1:3107",
      "Access-Control-Allow-Methods": "PUT,OPTIONS",
      "Access-Control-Allow-Headers": "content-type,x-upsert",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    const key = new URL(route.request().url()).pathname.slice(1);
    const metadata = grants.get(key)!;
    uploads.push(metadata);
    transferBytes.push(route.request().postDataBuffer()?.length ?? 0);
    await uploadGate;
    if (
      metadata.contentType === "video/mp4" &&
      options.failVideoOnce &&
      !failedVideo
    ) {
      failedVideo = true;
      return route.fulfill({
        status: 503,
        headers,
        body: "Upload unavailable",
      });
    }
    return route.fulfill({ status: 200, headers, json: { Key: key } });
  });
  await context.route("**/api/backend/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path.includes("/media/upload")) uploads.push({ request: path });
    if (path.includes("/media/files/")) {
      const bytes = path.endsWith("audio-a")
        ? recording()
        : Buffer.from("unplayable-video");
      const range = request.headers().range;
      const start = Number(range?.match(/^bytes=(\d+)-/)?.[1] ?? 0);
      return route.fulfill({
        status: range ? 206 : 200,
        body: bytes.subarray(start),
        headers: {
          "Content-Type": path.endsWith("audio-a") ? "audio/wav" : "video/mp4",
          "Accept-Ranges": "bytes",
          ...(range
            ? {
                "Content-Range": `bytes ${start}-${bytes.length - 1}/${bytes.length}`,
              }
            : {}),
        },
      });
    }
    let data: unknown = [];
    if (path.endsWith("/profiles/me"))
      data = {
        profileId: "profile-a",
        userId: "user-a",
        churchId: "church-a",
        branchId: "branch-a",
        branch: { name: "Main Branch" },
        firstName: "Media",
        lastName: "Viewer",
        role: ["media_team"],
        status: "active",
        isAdminHq: options.isHq ?? false,
        planFeatures: ["media"],
        permissions: [
          "sermons:list:read",
          "media:library:read",
          "media:folders:read",
          ...(editing ? ["sermons:update", "sermons:new:create"] : []),
        ],
      };
    else if (path.endsWith("/branches"))
      data = {
        data: [
          { branchId: "branch-a", name: "Main Branch" },
          { branchId: "branch-b", name: "East Branch" },
        ],
        total: 2,
      };
    else if (path.endsWith("/sermons/sermon-a")) {
      if (request.method() === "PATCH") {
        const body = request.postDataJSON();
        writes.push({ path, body });
        if (options.failSaveOnce && !failedSave) {
          failedSave = true;
          return route.fulfill({
            status: 503,
            json: {
              success: false,
              error: { message: "Sermon save temporarily failed" },
            },
          });
        }
        Object.assign(sermon, body);
      }
      data = sermon;
    } else if (path.endsWith("/sermons")) {
      if (request.method() === "POST") {
        const body = request.postDataJSON();
        writes.push({ path, body });
        Object.assign(sermon, body);
        data = sermon;
      } else data = { data: [sermon], total: 1 };
    } else if (path.endsWith("/media/library/folders"))
      data = assets.length ? [{ folder: "sermons", count: assets.length }] : [];
    else if (path.endsWith("/media/library"))
      data = { data: assets, total: assets.length };
    else if (path.endsWith("/media/upload/prepare")) {
      const metadata = request.postDataJSON();
      const key = `grant-${grants.size + 1}`;
      grants.set(key, metadata);
      data = { ticket: key, uploadUrl: `https://storage.example/${key}` };
    } else if (path.endsWith("/media/upload/complete")) {
      const metadata = grants.get(request.postDataJSON().ticket)!;
      const asset = metadata.contentType === "video/mp4" ? video : audio;
      assets.push(asset);
      data = {
        assetId: asset.assetId,
        url: asset.url,
        path: `sermons/church-a/${asset.assetId}`,
        size: metadata.size,
        contentType: metadata.contentType,
      };
    } else if (path.endsWith("/unread-count")) data = { count: 0 };
    else if (path.endsWith("/notifications") || path.endsWith("/auth/sessions"))
      data = { data: [], total: 0 };
    else if (path.endsWith("/bookmark")) data = { bookmarked: false };
    return route.fulfill({ json: { success: true, data } });
  });
  return { writes, uploads, releaseUpload, transferBytes, sermon };
}

for (const width of [320, 1440])
  for (const theme of ["light", "dark"]) {
    test(`single sermon form saves details and both links together at ${width}px ${theme}`, async ({
      page,
      context,
    }, info) => {
      await context.addInitScript(
        (theme) => localStorage.setItem("theme", theme),
        theme,
      );
      const state = await fixture(context, true);
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/library/sermons/sermon-a/edit");
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
      }, theme);
      await expect(
        page.getByLabel("Audio link", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByLabel("Video link", { exact: true }),
      ).toBeVisible();
      expect(await page.locator('input[type="file"]').count()).toBe(0);
      await expect(
        page.getByRole("tablist", { name: "Sermon sections" }),
      ).toHaveCount(0);
      await page.getByLabel("Title", { exact: true }).fill("Sunday Together");
      await page
        .getByLabel("Audio link", { exact: true })
        .fill("https://soundcloud.com/church/sunday-message");
      await page
        .getByLabel("Video link", { exact: true })
        .fill("https://youtu.be/abcdefghijk");
      await page
        .getByRole("button", { name: "Save sermon", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Save sermon", exact: true }),
      ).toBeEnabled();
      expect(state.writes).toHaveLength(1);
      expect(state.uploads).toHaveLength(0);
      expect(state.writes[0]).toMatchObject({
        path: "/api/backend/sermons/sermon-a",
        body: {
          title: "Sunday Together",
          audioUrl: "https://soundcloud.com/church/sunday-message",
          videoUrl: "https://youtu.be/abcdefghijk",
        },
      });
      await page.reload();
      await expect(page.getByLabel("Audio link", { exact: true })).toHaveValue(
        "https://soundcloud.com/church/sunday-message",
      );
      await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
        "Sunday Together",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: info.outputPath(`sermon-form-${width}-${theme}.png`),
        fullPage: true,
      });
    });
  }

test("malicious URLs and embed code show field errors without saving or uploading", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  await page.goto("/library/sermons/sermon-a/edit");
  for (const bad of [
    "javascript:alert(1)",
    '<iframe src="https://evil.org"></iframe>',
    "https://example.org/%253Cscript%253E",
    "https://127.0.0.1/audio.mp3",
    "https://user:pass@example.org/audio.mp3",
    "https://youtube.com/channel/not-a-video",
  ]) {
    await page.getByLabel("Audio link", { exact: true }).fill(bad);
    await page
      .getByRole("button", { name: "Save sermon", exact: true })
      .click();
    await expect(
      page.getByLabel("Audio link", { exact: true }),
    ).toHaveAttribute("aria-invalid", "true");
    await expect(
      page.getByLabel("Audio link", { exact: true }),
    ).toHaveAccessibleDescription(
      "Paste a valid public HTTPS recording link, not embed code.",
    );
    await expect(
      page
        .getByRole("region", { name: "Notifications alt+T" })
        .getByText(
          "Paste a valid public HTTPS recording link, not embed code.",
          { exact: true },
        )
        .last(),
    ).toBeVisible();
    expect(state.writes).toHaveLength(0);
  }
  expect(state.uploads).toHaveLength(0);
  await expect(page.locator('iframe[src*="evil.org"]')).toHaveCount(0);
});

test("one failed save preserves all drafts and retries the same sermon without an upload", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true, { failSaveOnce: true });
  await page.goto("/library/sermons/sermon-a/edit");
  await page.getByLabel("Title", { exact: true }).fill("Kept draft");
  await page
    .getByLabel("Audio link", { exact: true })
    .fill("https://cdn.example.org/message.mp3");
  await page
    .getByLabel("Video link", { exact: true })
    .fill("https://vimeo.com/123456");
  await page.getByRole("button", { name: "Save sermon", exact: true }).click();
  await expect(
    page.getByText("Sermon could not be saved", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Kept draft",
  );
  await expect(page.getByLabel("Audio link", { exact: true })).toHaveValue(
    "https://cdn.example.org/message.mp3",
  );
  await page.getByRole("button", { name: "Save sermon", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save sermon", exact: true }),
  ).toBeEnabled();
  expect(state.writes).toHaveLength(2);
  expect(state.writes[1].body).toEqual(state.writes[0].body);
  expect(state.uploads).toHaveLength(0);
});

test("clearing recording links explicitly sends null and retains other sermon details", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true, { withRecordings: true });
  await page.goto("/library/sermons/sermon-a/edit");
  await page.getByLabel("Audio link", { exact: true }).fill("");
  await page.getByLabel("Video link", { exact: true }).fill("");
  await page.getByRole("button", { name: "Save sermon", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save sermon", exact: true }),
  ).toBeEnabled();
  expect(state.writes[0].body).toMatchObject({
    audioUrl: null,
    videoUrl: null,
    title: "Sunday Message",
  });
});

test("new sermons create once with links and navigate directly to playback", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  await page.goto("/library/sermons/new");
  await page.getByLabel("Title", { exact: true }).fill("New message");
  await page.getByLabel("Date", { exact: true }).click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  const apply = page.getByRole("button", { name: "Apply", exact: true });
  if (await apply.count()) await apply.click();
  await page
    .getByLabel("Audio link", { exact: true })
    .fill("https://cdn.example.org/message.mp3");
  await page
    .getByLabel("Video link", { exact: true })
    .fill("https://youtu.be/abcdefghijk");
  await page
    .getByRole("button", { name: "Create sermon", exact: true })
    .click();
  await expect(page).toHaveURL(/\/library\/sermons\/sermon-a$/);
  expect(state.writes).toHaveLength(1);
  expect(state.writes[0].body).toMatchObject({
    audioUrl: "https://cdn.example.org/message.mp3",
    videoUrl: "https://youtu.be/abcdefghijk",
    title: "New message",
  });
  expect(state.uploads).toHaveLength(0);
});

test("HQ saves the selected branch and both recording links in the same update", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true, { isHq: true });
  await page.goto("/library/sermons/sermon-a/edit");
  await page.getByLabel("Branch", { exact: true }).click();
  await page.getByRole("option", { name: "East Branch", exact: true }).click();
  await page
    .getByLabel("Audio link", { exact: true })
    .fill("https://cdn.example.org/message.mp3");
  await page.getByRole("button", { name: "Save sermon", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save sermon", exact: true }),
  ).toBeEnabled();
  expect(state.writes[0].body).toMatchObject({
    branchId: "branch-b",
    audioUrl: "https://cdn.example.org/message.mp3",
  });
});

test("readers retain protected legacy playback and receive no upload or edit controls", async ({
  page,
  context,
}) => {
  await fixture(context, false);
  await page.goto("/library/sermons/sermon-a");
  const audio = page.locator("audio");
  await expect(audio).toHaveAttribute(
    "src",
    "/api/backend/media/files/audio-a",
  );
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
    .toBe(10);
  await expect(
    page.getByRole("link", { name: "Open original audio", exact: true }),
  ).toHaveAttribute("href", "/api/backend/media/files/audio-a");
  await expect(
    page.getByRole("link", { name: "Edit", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(
    page.getByText(
      "This recording could not play here. Open the original or update the link.",
      { exact: true },
    ),
  ).toBeVisible();
});

for (const [provider, kind, url, host] of [
  [
    "YouTube",
    "video",
    "https://youtu.be/abcdefghijk",
    "www.youtube-nocookie.com",
  ],
  ["Vimeo", "video", "https://vimeo.com/123456/abcdef1234", "player.vimeo.com"],
  [
    "SoundCloud",
    "audio",
    "https://soundcloud.com/church/message",
    "w.soundcloud.com",
  ],
  [
    "Spotify",
    "audio",
    "https://open.spotify.com/episode/0123456789abcdefghijkl",
    "open.spotify.com",
  ],
  [
    "Apple Podcasts",
    "audio",
    "https://podcasts.apple.com/us/podcast/church/id12345?i=6789",
    "embed.podcasts.apple.com",
  ],
  [
    "Mixcloud",
    "audio",
    "https://mixcloud.com/church/message/",
    "www.mixcloud.com",
  ],
  [
    "Loom",
    "video",
    "https://loom.com/share/0123456789abcdef0123456789abcdef",
    "www.loom.com",
  ],
  [
    "Wistia",
    "video",
    "https://church.wistia.com/medias/abcdefghij",
    "fast.wistia.net",
  ],
] as const)
  test(`${provider} uses a fixed trusted embed and safe original link`, async ({
    page,
    context,
  }) => {
    const state = await fixture(context, false);
    state.sermon.audioUrl = kind === "audio" ? url : undefined;
    state.sermon.videoUrl = kind === "video" ? url : undefined;
    await page.goto("/library/sermons/sermon-a");
    const frame = page.locator(`[data-sermon-player="${kind}"] iframe`);
    await expect(frame).toHaveAttribute(
      "src",
      new RegExp(`^https://${host.replaceAll(".", "\\.")}/`),
    );
    await expect(frame).toHaveAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-presentation",
    );
    await expect(frame).toHaveAttribute(
      "referrerpolicy",
      "strict-origin-when-cross-origin",
    );
    await expect(
      page.getByRole("link", { name: `Open original ${kind}`, exact: true }),
    ).toHaveAttribute("rel", "noopener noreferrer");
  });

test("direct audio and video decode and play without proxying or storing external files", async ({
  page,
  context,
}, info) => {
  const state = await fixture(context, false);
  state.sermon.audioUrl = "https://cdn.example.org/message.wav";
  state.sermon.videoUrl = "https://cdn.example.org/message.mp4";
  await page.goto("/library/sermons/sermon-a");
  const audio = page.locator("audio"),
    video = page.locator("video");
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
    .toBe(10);
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.duration))
    .toBe(1);
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState))
    .toBeGreaterThanOrEqual(2);
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.videoWidth))
    .toBe(160);
  await video.evaluate((el: HTMLVideoElement) => el.play());
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(0);
  await video.evaluate((el: HTMLVideoElement) => el.pause());
  await page.locator('[data-sermon-player="audio"]').click();
  await audio.evaluate((el: HTMLAudioElement) => el.play());
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused))
    .toBe(false);
  expect(state.uploads).toHaveLength(0);
  expect(state.writes).toHaveLength(0);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`sermon-players-${width}.png`),
      fullPage: true,
    });
  }
});

test("unsafe historical URLs are never rendered as media sources or executable links", async ({
  page,
  context,
}) => {
  const state = await fixture(context, false);
  state.sermon.audioUrl = "javascript:alert(1)";
  state.sermon.videoUrl = '<iframe src="https://evil.org"></iframe>';
  await page.goto("/library/sermons/sermon-a");
  await expect(
    page.getByText(
      "This recording link is invalid. Edit the sermon to replace it.",
      { exact: true },
    ),
  ).toHaveCount(2);
  await expect(
    page.locator(
      "[data-detail-media] iframe,[data-detail-media] video,[data-detail-media] audio,[data-detail-media] a",
    ),
  ).toHaveCount(0);
});

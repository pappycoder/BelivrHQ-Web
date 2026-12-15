import { describe, it, expect } from "vitest";
import fixtures from "./sermon-link-fixtures.json";
import { normalizeRecordingUrl } from "./sermon-link-policy";
import { sermonPlayer } from "./sermon-player";
describe("sermon link security and provider adapters", () => {
  it.each(fixtures.valid)("accepts recording URL %s", (url) =>
    expect(normalizeRecordingUrl(url)).toBeDefined(),
  );
  it.each(fixtures.invalid)(
    "rejects unsafe or malformed recording %s",
    (url) => {
      expect(normalizeRecordingUrl(url)).toBeUndefined();
      expect(sermonPlayer(url, "audio")).toBeUndefined();
      expect(sermonPlayer(url, "video")).toBeUndefined();
    },
  );
  it.each([
    [
      "https://youtube.com/live/abcdefghijk?t=1m30s",
      "video",
      "https://www.youtube-nocookie.com/embed/abcdefghijk?start=90",
    ],
    [
      "https://youtu.be/abcdefghijk#t=90",
      "audio",
      "https://www.youtube-nocookie.com/embed/abcdefghijk?start=90",
    ],
    [
      "https://vimeo.com/123456/abcdef1234",
      "video",
      "https://player.vimeo.com/video/123456?h=abcdef1234",
    ],
    [
      "https://player.vimeo.com/video/123456?h=abcdef1234&autoplay=1",
      "video",
      "https://player.vimeo.com/video/123456?h=abcdef1234",
    ],
    [
      "https://soundcloud.com/church/message?secret_token=s-test",
      "audio",
      "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fchurch%2Fmessage%3Fsecret_token%3Ds-test&auto_play=false",
    ],
    [
      "https://open.spotify.com/intl-en/episode/0123456789abcdefghijkl?si=tracking",
      "audio",
      "https://open.spotify.com/embed/episode/0123456789abcdefghijkl",
    ],
    [
      "https://podcasts.apple.com/us/podcast/church/id1234?i=5678&at=tracking",
      "audio",
      "https://embed.podcasts.apple.com/us/podcast/church/id1234?i=5678",
    ],
    [
      "https://mixcloud.com/church/message/",
      "audio",
      "https://www.mixcloud.com/widget/iframe/?feed=%2Fchurch%2Fmessage%2F",
    ],
    [
      "https://loom.com/share/0123456789abcdef0123456789abcdef",
      "video",
      "https://www.loom.com/embed/0123456789abcdef0123456789abcdef",
    ],
    [
      "https://church.wistia.com/medias/abcdefghij",
      "video",
      "https://fast.wistia.net/embed/iframe/abcdefghij",
    ],
  ] as const)("constructs a trusted player for %s", (url, kind, expected) =>
    expect(sermonPlayer(url, kind)?.embed).toBe(expected),
  );
  it.each([
    "https://youtube.com.evil.org/watch?v=abcdefghijk",
    "https://fake-youtube.com/watch?v=abcdefghijk",
    "https://evil.org/embed/iframe/abcdefghij",
    "https://cdn.example.org/video.mp4?token=signed",
  ])("never embeds arbitrary host %s", (url) =>
    expect(sermonPlayer(url, "video")?.embed).toBeUndefined(),
  );
  it("preserves signed media parameters and maps legacy files through the protected route", () => {
    expect(sermonPlayer(fixtures.valid[1], "video")?.url).toBe(
      fixtures.valid[1],
    );
    expect(
      sermonPlayer(
        "https://old-api.example.org/api/v1/media/files/asset-a",
        "audio",
      )?.url,
    ).toBe("/api/backend/media/files/asset-a");
  });
  it("bounds input and rejects non-strings/control characters before trimming", () => {
    for (const url of [
      null,
      {},
      ["https://example.org/a.mp3"],
      "https://example.org/" + "a".repeat(4096),
      "\nhttps://example.org/a.mp3",
    ])
      expect(normalizeRecordingUrl(url)).toBeUndefined();
    expect(normalizeRecordingUrl("  https://example.org/a.mp3  ")).toBe(
      "https://example.org/a.mp3",
    );
  });
});

import { normalizeRecordingUrl } from "./sermon-link-policy";
export type SermonPlayer = {
  url: string;
  provider: string;
  embed?: string;
  audioEmbed?: boolean;
};

/** Construct trusted player URLs from validated identifiers; never embed arbitrary pages. */
export function sermonPlayer(
  value: string,
  kind: "audio" | "video",
): SermonPlayer | undefined {
  const url = normalizeRecordingUrl(value);
  if (!url) return;
  const result: SermonPlayer = { url, provider: "Direct recording" };
  if (url.startsWith("/")) return result;
  const parsed = new URL(url),
    host = parsed.hostname.replace(/^www\./, ""),
    path = parsed.pathname;
  const embed = (
    provider: string,
    source: string,
    audioEmbed = kind === "audio",
  ) => ({ url, provider, embed: source, audioEmbed });
  if (
    [
      "youtube.com",
      "m.youtube.com",
      "youtube-nocookie.com",
      "youtu.be",
    ].includes(host)
  ) {
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : (parsed.searchParams.get("v") ??
          path.match(/^\/(?:embed|shorts|live)\/([^/]+)\/?$/)?.[1]);
    if (id && /^[\w-]{11}$/.test(id)) {
      const player = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
      const time =
        parsed.searchParams.get("start") ??
        parsed.searchParams.get("t") ??
        parsed.hash.match(/^#t=(.+)$/)?.[1];
      const match = time?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
      const seconds = match
        ? Number(match[1] ?? 0) * 3600 +
          Number(match[2] ?? 0) * 60 +
          Number(match[3] ?? 0)
        : 0;
      if (seconds > 0 && seconds <= 86400)
        player.searchParams.set("start", String(seconds));
      return embed("YouTube", player.href, false);
    }
    return { ...result, provider: "YouTube" };
  }
  if (["vimeo.com", "player.vimeo.com"].includes(host)) {
    const match = path.match(/^\/(?:video\/)?(\d+)(?:\/([a-f0-9]+))?\/?$/i);
    if (match) {
      const player = new URL(`https://player.vimeo.com/video/${match[1]}`);
      const hash = match[2] ?? parsed.searchParams.get("h");
      if (hash && /^[a-f0-9]+$/i.test(hash)) player.searchParams.set("h", hash);
      return embed("Vimeo", player.href, false);
    }
  }
  if (kind === "audio") {
    if (
      ["soundcloud.com", "api.soundcloud.com"].includes(host) &&
      /^\/[\w-]+\/[\w-]+(?:\/[\w-]+)?\/?$/.test(path)
    ) {
      const source = new URL(url);
      source.hash = "";
      const player = new URL("https://w.soundcloud.com/player/");
      player.searchParams.set("url", source.href);
      player.searchParams.set("auto_play", "false");
      return embed("SoundCloud", player.href);
    }
    if (host === "open.spotify.com") {
      const match = path.match(
        /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(episode|show|track|album|playlist)\/([a-zA-Z0-9]{22})\/?$/,
      );
      if (match)
        return embed(
          "Spotify",
          `https://open.spotify.com/embed/${match[1]}/${match[2]}`,
        );
    }
    if (
      ["podcasts.apple.com", "embed.podcasts.apple.com"].includes(host) &&
      /^\/[a-z]{2}\/podcast\/(?:[^/]+\/)?id\d+\/?$/.test(path)
    ) {
      const player = new URL(`https://embed.podcasts.apple.com${path}`);
      const episode = parsed.searchParams.get("i");
      if (episode && /^\d+$/.test(episode))
        player.searchParams.set("i", episode);
      return embed("Apple Podcasts", player.href);
    }
    if (host === "mixcloud.com" && /^\/[\w-]+\/[\w-]+\/?$/.test(path)) {
      const player = new URL("https://www.mixcloud.com/widget/iframe/");
      player.searchParams.set("feed", path.endsWith("/") ? path : path + "/");
      return embed("Mixcloud", player.href);
    }
  }
  if (kind === "video") {
    if (["loom.com", "useloom.com"].includes(host)) {
      const id = path.match(/^\/(?:share|embed)\/([a-f0-9]{32})\/?$/i)?.[1];
      if (id) return embed("Loom", `https://www.loom.com/embed/${id}`, false);
    }
    if (/^(?:[a-z0-9-]+\.)?wistia\.(?:com|net)$/.test(host)) {
      const id = path.match(
        /^\/(?:medias|embed\/iframe)\/([a-z0-9]{10})\/?$/,
      )?.[1];
      if (id)
        return embed(
          "Wistia",
          `https://fast.wistia.net/embed/iframe/${id}`,
          false,
        );
    }
  }
  return result;
}

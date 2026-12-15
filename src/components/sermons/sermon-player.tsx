"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { sermonPlayer } from "@/lib/sermon-player";

export function SermonMediaPlayer({
  src,
  kind,
  title,
}: {
  src: string;
  kind: "audio" | "video";
  title: string;
}) {
  const player = sermonPlayer(src, kind);
  const [failed, setFailed] = useState<string>();
  if (!player)
    return (
      <p role="alert" className="text-sm text-destructive">
        This recording link is invalid. Edit the sermon to replace it.
      </p>
    );
  return (
    <section data-sermon-player={kind} className="min-w-0 space-y-3">
      <p className="text-sm font-medium">
        {kind === "audio" ? "Listen" : "Watch"} · {player.provider}
      </p>
      {player.embed ? (
        <iframe
          key={player.embed}
          src={player.embed}
          title={`${title} — ${kind}`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className={`w-full rounded-xl border border-line ${player.audioEmbed ? "h-[352px]" : "aspect-video"}`}
          onError={() => setFailed(player.url)}
        />
      ) : kind === "audio" ? (
        <audio
          key={player.url}
          src={player.url}
          controls
          preload="metadata"
          aria-label={`${title} — audio`}
          className="w-full"
          onError={() => setFailed(player.url)}
        />
      ) : (
        <video
          key={player.url}
          src={player.url}
          controls
          playsInline
          preload="metadata"
          aria-label={`${title} — video`}
          className="aspect-video w-full rounded-xl bg-black"
          onError={() => setFailed(player.url)}
        />
      )}
      {failed === player.url && (
        <p role="status" className="text-sm text-ink-soft">
          This recording could not play here. Open the original or update the
          link.
        </p>
      )}
      <a
        href={player.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 items-center gap-2 text-sm text-brand underline underline-offset-4"
      >
        <ExternalLink className="size-3.5" aria-hidden="true" />
        Open original {kind}
      </a>
    </section>
  );
}

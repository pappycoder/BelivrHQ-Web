"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const DEFAULT_PERSON_IMAGE = "/images/defaults/person.png";
export const DEFAULT_CHURCH_IMAGE = "/images/defaults/church.png";

/** Profile photos fall back to a person icon; church identities retain their artwork. */
export function IdentityImage({ src, alt = "", kind = "person", className }: {
  src?: string | null;
  alt?: string;
  kind?: "person" | "church";
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const fallback = kind === "church" ? DEFAULT_CHURCH_IMAGE : DEFAULT_PERSON_IMAGE;
  const image = src && failedUrl !== src ? src : fallback;
  if (kind === "person" && (!src || failedUrl === src)) return <span data-person-icon role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined} className={cn("flex size-full items-center justify-center bg-brand-soft text-brand", className)}><UserRound className="size-[55%]" aria-hidden="true" /></span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={alt} width={256} height={256}
      className={cn("size-full object-cover", image === fallback && "bg-sky-50 dark:bg-sky-950/40 object-contain p-[8%]", className)}
      onError={image !== fallback ? () => setFailedUrl(src ?? null) : undefined} />
  );
}

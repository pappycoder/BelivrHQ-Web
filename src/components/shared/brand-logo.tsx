"use client";

import { BRAND_NAME } from "@/lib/brand/identity";
import Image from "next/image";
import { cn } from "@/lib/utils";

export const BELIVRHQ_NAME = BRAND_NAME;
interface BrandLogoProps {
  variant?: "full" | "mark";
  /** Auto follows the saved app theme; light is reversed artwork for fixed dark surfaces. */
  tone?: "auto" | "default" | "light";
  className?: string;
  emblemClassName?: string;
  wordmarkClassName?: string;
  priority?: boolean;
}

/** Approved outlined wordmark and structural symbol. Never recolour with CSS filters. */
export function BrandLogo({
  variant = "full",
  tone = "auto",
  className,
  emblemClassName,
  wordmarkClassName,
  priority = false,
}: BrandLogoProps) {
  const mark = variant === "mark";
  const asset = mark ? "symbol" : "wordmark";
  const sizing = cn(
    mark ? "size-9" : "h-10 w-auto",
    emblemClassName,
    !mark && wordmarkClassName,
  );
  const render = (selected: "navy" | "light", visibility?: string) => (
    <Image
      src={`/brand/belivrhq-${asset}-${selected}.svg`}
      alt={BRAND_NAME}
      width={mark ? 460 : 916}
      height={mark ? 542 : 245}
      unoptimized
      priority={priority}
      className={cn("shrink-0 object-contain", sizing, visibility)}
    />
  );
  return (
    <span
      data-brand-logo={variant}
      data-brand-tone={tone}
      className={cn("inline-flex shrink-0 items-center select-none", className)}
    >
      {tone === "auto" ? (
        <>
          {render("navy", "block dark:hidden")}
          {render("light", "hidden dark:block")}
        </>
      ) : (
        render(tone === "light" ? "light" : "navy")
      )}
    </span>
  );
}

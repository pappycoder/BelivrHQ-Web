"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BrandLogo } from "@/components/shared/brand-logo";
import styles from "./home-preloader.module.css";

const INTRO_MS = 5000;

/** A bounded home-page intro; page content is already rendered underneath. */
export function HomePreloader({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(true);
  const [playing, setPlaying] = useState(false);
  const introStarted = useRef<number | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const finish = useCallback(() => {
    delete document.documentElement.dataset.introStarted;
    const restoreFocus = overlay.current?.contains(document.activeElement);
    if (content.current) content.current.inert = false;
    setActive(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        const target =
          previousFocus.current?.isConnected &&
          previousFocus.current !== document.body
            ? previousFocus.current
            : content.current?.querySelector("h1");
        if (target instanceof HTMLElement) {
          if (!target.hasAttribute("tabindex") && target.tagName === "H1")
            target.tabIndex = -1;
          target.focus({ preventScroll: true });
        }
      });
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    const player = video.current;
    const page = content.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!player || !page || motion.matches) {
      finish();
      return;
    }

    // The CSS fallback starts before hydration. Never restart a finished intro
    // when a slow connection finally delivers the application JavaScript.
    if (introStarted.current === null) {
      const initial = document.documentElement.dataset.introStarted;
      introStarted.current = initial === undefined ? performance.now() : Number(initial);
      // Consume only this document's initial deadline. Client-side returns to
      // home get a fresh intro rather than reusing an expired timestamp.
      delete document.documentElement.dataset.introStarted;
    }
    const elapsed = performance.now() - introStarted.current;
    const budget = Math.max(0, INTRO_MS - (Number.isFinite(elapsed) ? elapsed : INTRO_MS));
    if (!budget) { finish(); return; }
    const started = performance.now();
    const oldOverflow = document.body.style.overflow;
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = "hidden";
    page.inert = true;
    overlay.current?.setAttribute("data-enhanced", "true");
    skip.current?.focus({ preventScroll: true });
    const timeout = window.setTimeout(finish, budget);
    const onMotion = () => {
      if (motion.matches) finish();
    };
    const onMetadata = () => {
      const remaining = (budget - (performance.now() - started)) / 1000;
      if (remaining <= 0.25 || !Number.isFinite(player.duration)) {
        finish();
        return;
      }
      // Fit the complete approved reveal into the remaining intro time.
      player.playbackRate = Math.min(
        16,
        Math.max(1, player.duration / remaining),
      );
      void player.play().catch(finish);
    };
    player.addEventListener("loadedmetadata", onMetadata);
    motion.addEventListener("change", onMotion);
    player.src = document.documentElement.classList.contains("dark")
      ? "/brand/motion/belivrhq-dark-reveal-1080p.mp4"
      : "/brand/motion/belivrhq-short-web-6s.mp4";
    player.load();

    return () => {
      clearTimeout(timeout);
      player.pause();
      player.removeEventListener("loadedmetadata", onMetadata);
      motion.removeEventListener("change", onMotion);
      page.inert = false;
      document.body.style.overflow = oldOverflow;
    };
  }, [active, finish]);

  return (
    <>
      {active && (
        <div
          ref={overlay}
          className={styles.overlay}
          data-home-preloader
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to BelivrHQ"
          onKeyDown={(event) => {
            if (event.key === "Escape") finish();
            if (event.key === "Tab") {
              event.preventDefault();
              skip.current?.focus();
            }
          }}
        >
          <div className={styles.stage}>
            {!playing && (
              <BrandLogo
                className={styles.fallback}
                wordmarkClassName={styles.fallbackArt}
                priority
              />
            )}
            <video
              ref={video}
              className={styles.video}
              muted
              playsInline
              preload="none"
              aria-hidden="true"
              onPlaying={() => setPlaying(true)}
              onEnded={finish}
              onError={finish}
            />
          </div>
          <button
            ref={skip}
            type="button"
            className={styles.skip}
            onClick={finish}
          >
            Skip intro <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
      <div ref={content} className={styles.content} data-home-content>
        {children}
      </div>
    </>
  );
}

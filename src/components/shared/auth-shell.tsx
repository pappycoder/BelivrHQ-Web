"use client";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ColorModeToggle } from "@/components/shared/color-mode-toggle";
import styles from "./auth-shell.module.css";
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={styles.shell}
        data-paper-root
        data-auth-shell
        data-public-page="account"
      >
        <aside className={styles.story}>
          <Link href="/" aria-label="BelivrHQ home" className={styles.brand}>
            <BrandLogo priority wordmarkClassName="h-12 w-auto" />
          </Link>
          <div className={styles.storyContent}>
            <h2>
              Your church,
              <br />
              <em>connected.</em>
            </h2>
            <p>One workspace for your ministry.</p>
          </div>
          <div />
        </aside>
        <main className={styles.main}>
          <header className={styles.topbar}>
            <Link href="/" className={styles.backLink}>
              ← Back to BelivrHQ
            </Link>
            <div className="flex items-center gap-3">
              <ColorModeToggle />
            </div>
          </header>
          <div className={styles.formArea} data-auth-form-area>
            {children}
          </div>
          <footer className={styles.mainFooter}>
            <span>© {new Date().getFullYear()} BelivrHQ</span>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}

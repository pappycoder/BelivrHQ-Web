import { CookieSettingsButton } from "@/components/privacy/cookie-preferences";
import Link from "next/link";
import { MarketingNavigation } from "@/components/marketing/landing-interactions";
import { BrandLogo } from "@/components/shared/brand-logo";

/**
 * @file Public shell for pre-auth / outside-workspace pages (billing hand-off,
 * payment return, offline, legal). Uses the landing page's header, inherits
 * the Paper design tokens via [data-paper-root], and carries none of the
 * workspace chrome.
 */
export function PublicPaperShell({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div data-paper-root data-public-page="information" data-public-width={narrow ? "narrow" : undefined} className="flex min-h-svh flex-col bg-background text-foreground">
      <div className="sticky top-0 z-50 print:hidden">
        <MarketingNavigation paper />
      </div>
      {/* Sticky navigation remains in flow; avoid a duplicate header offset. */}
      <main className="min-w-0 flex-1">{children}</main>
      <footer className="border-t border-line print:hidden">
        <div className="public-page-container flex flex-wrap items-center justify-between gap-4 py-7">
          <span className="flex items-center gap-2.5">
            <BrandLogo wordmarkClassName="h-9 w-auto" />
            <span className="text-xs uppercase tracking-wider text-ink-faint">
              Church management
            </span>
          </span>
          <span className="flex items-center gap-4 text-sm">
            <Link href="/help" className="text-ink-soft hover:text-ink">Help centre</Link>
            <Link href="/help/contact-support" className="text-ink-soft hover:text-ink">Contact support</Link>
            <Link href="/" className="text-ink-soft hover:text-ink">Home</Link>
            <CookieSettingsButton className="text-ink-soft hover:text-ink" />
          </span>
        </div>
      </footer>
    </div>
  );
}

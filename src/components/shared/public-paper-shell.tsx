import { MarketingNavigation } from "@/components/marketing/landing-interactions";
import { SiteFooter } from "@/components/shared/site-footer";

/**
 * @file Public shell for pre-auth / outside-workspace pages (billing hand-off,
 * payment return, offline, legal). Uses the landing page's header, inherits
 * the Paper design tokens via [data-paper-root], and carries none of the
 * workspace chrome.
 */
export function PublicPaperShell({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div id="top" data-paper-root data-public-page="information" data-public-width={narrow ? "narrow" : undefined} className="flex min-h-svh flex-col bg-background text-foreground">
      <div className="sticky top-0 z-50 print:hidden">
        <MarketingNavigation paper />
      </div>
      {/* Sticky navigation remains in flow; avoid a duplicate header offset. */}
      <main className="min-w-0 flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

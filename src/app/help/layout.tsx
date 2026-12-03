import { HelpShell } from "@/components/help/help-shell";
import { PublicPaperShell } from "@/components/shared/public-paper-shell";

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return (
    <PublicPaperShell>
      <div className="public-page-container pb-16 pt-4 sm:pt-6">
        <HelpShell>{children}</HelpShell>
      </div>
    </PublicPaperShell>
  );
}

import { PublicPaperShell } from "@/components/shared/public-paper-shell";
import { StatusPage } from "@/components/shared/status-page";
export const metadata = { title: "Offline workspace - BelivrHQ", robots: { index: false, follow: false } };
export default function OfflinePage() {
  return <PublicPaperShell><StatusPage kind="offline" /></PublicPaperShell>;
}

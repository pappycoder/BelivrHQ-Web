import { PublicPaperShell } from "@/components/shared/public-paper-shell";
import { StatusPage } from "@/components/shared/status-page";
export default function NotFound() {
  return <PublicPaperShell><StatusPage kind="missing" /></PublicPaperShell>;
}

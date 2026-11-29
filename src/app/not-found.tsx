import Link from "next/link";
import { PublicPaperShell } from "@/components/shared/public-paper-shell";

export default function NotFound() {
  return <PublicPaperShell><div className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center gap-5 px-6 py-12">
    <p className="text-sm font-medium text-brand">404 · Page not found</p>
    <h1 className="font-display text-3xl font-semibold text-foreground">We couldn’t find that page</h1>
    <p className="text-sm leading-relaxed text-ink-soft">The link may have changed. Return to the home page or visit the Help Centre.</p>
    <div className="flex flex-wrap gap-3"><Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-medium text-primary-foreground">Back to home</Link><Link href="/help" className="inline-flex min-h-11 items-center rounded-lg border border-line bg-card px-5 text-sm font-medium">Help Centre</Link></div>
  </div></PublicPaperShell>;
}

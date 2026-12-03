import Link from "next/link";
import { ArrowLeft, ArrowRight, FileQuestion, ShieldCheck, WifiOff, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./status-page.module.css";

const variants = {
  missing: { code: "404", label: "Page not found", title: "We couldn’t find that page", description: "The link may have changed or the page may no longer be available. You can return home or find what you need in the Help Centre.", icon: FileQuestion },
  forbidden: { code: "403", label: "Permission required", title: "Access denied", description: "You don't have permission to view this page. Contact your church admin if you believe this is a mistake.", icon: ShieldCheck },
  error: { code: "500", label: "Something went wrong", title: "Let’s get you back on track", description: "We couldn’t load this page. Please try again in a moment. If the problem continues, contact support.", icon: Wrench },
  offline: { code: "Offline", label: "Connection unavailable", title: "Offline access is temporarily unavailable", description: "Please reconnect to continue using BelivrHQ. Once your connection is restored, try opening the page again.", icon: WifiOff },
};
/** Shared recovery layout; each caller retains its actual routing and access rules. */
export function StatusPage({ kind, title, description, action, compact = false }: {
  kind: keyof typeof variants; title?: string; description?: string; action?: React.ReactNode; compact?: boolean;
}) {
  const content = variants[kind]; const Icon = content.icon;
  return <section data-status-page={kind} className={cn(styles.status, compact && styles.compact)} aria-labelledby={`status-${kind}-title`}>
    <div className={styles.visual} aria-hidden="true"><span className={styles.code}>{content.code}</span><span className={styles.symbol}><Icon size={30} strokeWidth={1.5} /></span></div>
    <div className={styles.content}>
      <p className={styles.eyebrow}>BelivrHQ · {content.label}</p>
      <h1 id={`status-${kind}-title`} className={styles.title}>{title ?? content.title}</h1>
      <p className={styles.description}>{description ?? content.description}</p>
      <div className={styles.actions}>{action ?? <Link href={kind === "forbidden" ? "/home" : "/"} className={styles.primary}><ArrowLeft size={16} aria-hidden="true" />{kind === "forbidden" ? "Back to workspace" : "Back to home"}</Link>}<Link href="/help" className={styles.secondary}>Help Centre<ArrowRight size={16} aria-hidden="true" /></Link></div>
      <p className={styles.note}>Need a hand? <Link href="/help/contact-support">Contact support</Link></p>
    </div>
  </section>;
}

import { BrandLogo } from "@/components/shared/brand-logo";
import { LegalNavigation } from "@/components/legal/legal-navigation";
import { LEGAL_COMPANY } from "@/lib/legal/company";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import styles from "./site-footer.module.css";

/**
 * @file Shared public footer. Ports the landing page's marketing footer to
 * every public-paper surface while keeping its glass treatment and brand
 * typography. The only per-surface difference is where the Explore anchors and
 * the back-to-top control point.
 */
export function SiteFooter({ variant = "public" }: { variant?: "landing" | "public" }) {
  const onLanding = variant === "landing";

  return (
    <footer className={`${styles.footer} print:hidden`}>
      <div className={`public-page-container ${styles.footerInner}`}>
        <div className={styles.footerTop}>
          <div className={styles.footerIdentity}>
            <Link href="/" className={styles.brand} aria-label="BelivrHQ home">
              <BrandLogo wordmarkClassName="h-11 w-auto" />
            </Link>
            <p>
              Keep your church organised and your people connected.
            </p>
          </div>
          <div className={styles.footerGroup}>
            <h2>Explore</h2>
            <nav aria-label="Footer navigation">
              <a href={onLanding ? "#product" : "/#product"}>The platform</a>
              <a href={onLanding ? "#pricing" : "/#pricing"}>Pricing</a>
              <a href={onLanding ? "#questions" : "/#questions"}>FAQs</a>
              <Link href="/help">Help Centre</Link>
              <Link href="/login">
                Sign in <ArrowUpRight size={13} />
              </Link>
            </nav>
          </div>
          <div id="legal" className={styles.footerGroup}>
            <h2>Legal &amp; Privacy</h2>
            <LegalNavigation />
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>
            © {new Date().getFullYear()}{" "}
            <a href="https://pappycoder.com" target="_blank" rel="noopener noreferrer" className={styles.companyLink}>
              {LEGAL_COMPANY.name}
            </a>. BelivrHQ, built for the people behind
            the ministry.
          </span>
          <a href={onLanding ? "#hero-title" : "#top"}>
            Back to top <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </footer>
  );
}

"use client";
import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { hasConsent } from "@/lib/cookie-consent";
import { retryPage } from "@/lib/retry-page";
import { StatusPage } from "./status-page";
import styles from "./status-page.module.css";
export function PageError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { if (hasConsent("diagnostics")) Sentry.captureException(error); }, [error]);
  return <StatusPage kind="error" action={<button type="button" className={styles.primary} onClick={() => void retryPage()}>Try again</button>} />;
}

"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { observeAcquisition, clearAttribution } from "@/lib/acquisition";
import { hasConsent, subscribeConsent } from "@/lib/cookie-consent";
export function AcquisitionObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const sync = () => {
      if (!hasConsent("analytics")) { clearAttribution(); return; }
      if (pathname === "/") observeAcquisition("landing_visit");
      if (pathname === "/register") observeAcquisition("registration_started");
    };
    sync(); return subscribeConsent(sync);
  }, [pathname]);
  return null;
}

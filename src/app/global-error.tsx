"use client";
import { useEffect } from "react";
import { applyPaperBrand } from "@/lib/paper-brand";
import { inter, interTight } from "@/lib/fonts";
import { PageError } from "@/components/shared/page-error";
export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    let theme = "light";
    try { theme = localStorage.getItem("theme") ?? "light"; } catch { /* Keep the default light appearance when storage is unavailable. */ }
    const dark = theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("light", !dark);
    document.body.style.colorScheme = dark ? "dark" : "light";
    document.documentElement.style.setProperty("--primary-foreground", dark ? "#11151d" : "#fff");
    applyPaperBrand();
  }, []);
  return <html lang="en" className={`${inter.variable} ${interTight.variable} light`}><head><title>Something went wrong | BelivrHQ</title><meta name="robots" content="noindex,nofollow" /></head><body style={{ margin: 0, minHeight: "100svh", background: "light-dark(#f5f7fb, #11151d)", colorScheme: "light", display: "grid", alignItems: "center" }}><PageError error={error} /></body></html>;
}

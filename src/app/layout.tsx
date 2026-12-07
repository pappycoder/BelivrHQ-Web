import type { Metadata, Viewport } from "next";
import { inter, interTight, fraunces } from "@/lib/fonts";
import "sonner/dist/styles.css";
import "./globals.css";
import "./modern-ui.css";
import "./form-system.css";
import "./glass-system.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { Providers } from "@/components/providers/providers";
import { RecordRowNavigation } from "@/components/shared/record-row-navigation";
import { FieldFeedback } from "@/components/shared/field-feedback";
import { SonnerProvider } from "@/components/providers/sonner-provider";
import {
  BRAND_COLOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  absoluteUrl,
} from "@/lib/site";

import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/brand/favicon-light.svg", type: "image/svg+xml", sizes: "any", media: "(prefers-color-scheme: light)" },
      { url: "/brand/favicon-dark.svg", type: "image/svg+xml", sizes: "any", media: "(prefers-color-scheme: dark)" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BelivrHQ",
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  applicationName: SITE_NAME,
  category: "Church management software",
  referrer: "strict-origin-when-cross-origin",
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: PRIVATE_ROBOTS,
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: BRAND_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-design="glass"
      className={cn(
        inter.variable,
        fraunces.variable,
        interTight.variable,
        "dark h-full antialiased",
      )}
      suppressHydrationWarning
    >
      <head>
        <noscript><style>{"[data-home-preloader]{display:none!important}"}</style></noscript>
        <script dangerouslySetInnerHTML={{ __html: "if(location.pathname==='/')document.documentElement.dataset.introStarted=String(performance.now());try{if(sessionStorage.getItem('belivrhq:home-intro-seen'))document.documentElement.dataset.introSeen='true'}catch(e){document.documentElement.dataset.introSeen='true'}" }} />
      </head>
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
      >
        {/* Pre-paint accent application: the stored Paper brand (if any) is
            resolved to <html> custom props before first paint; the pre-paint
            next-themes script above has already applied .dark. Values mirror
            src/lib/paper-brand.ts; PaperBrandSync re-applies after mount. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{for(var j=0;j<2;j++){var z=j?sessionStorage:localStorage;var ks=Object.keys(z);for(var i=0;i<ks.length;i++){var k=ks[i];if(/^churchos[:-]/.test(k)){var n=k.replace(/^churchos/,"belivrhq");if(z.getItem(n)===null)z.setItem(n,z.getItem(k))}}}var s=JSON.parse(localStorage.getItem("belivrhq:paper-brand")||"null");if(s){var d=document.documentElement.classList.contains("dark");var b=d?s.brandDark:s.brand;var st=document.documentElement.style;st.setProperty("--brand",b);st.setProperty("--brand-soft",d?s.softDark:s.soft);st.setProperty("--ring","color-mix(in oklab, "+b+" 40%, transparent)")}}catch(e){}`,
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <FieldFeedback />
            <RecordRowNavigation />
            <Providers>{children}</Providers>
            <SonnerProvider />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import localFont from "next/font/local";
export const inter = localFont({
  src: "../assets/fonts/inter-variable.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

// Preserve the established local display and body faces.
export const fraunces = localFont({
  src: "../assets/fonts/fraunces-variable.woff2",
  weight: "100 900",
  style: "normal",
  adjustFontFallback: "Times New Roman",
  variable: "--font-fraunces",
  display: "swap",
});

export const interTight = localFont({
  preload: false,
  src: "../assets/fonts/inter-tight-variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter-tight",
  display: "swap",
});

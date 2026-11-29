"use client";

import * as React from "react";
import { PaperBrandSync } from "@/components/paper/shell/paper-brand-sync";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}><PaperBrandSync />{children}</NextThemesProvider>;
}

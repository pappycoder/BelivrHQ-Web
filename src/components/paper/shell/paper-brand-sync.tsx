"use client";

import * as React from "react";
import { applyPaperBrand, subscribePaperBrand } from "@/lib/paper-brand";

/** Mounted once in the root theme provider: keeps the live accent in sync across
 *  tabs, manual changes, and light/dark flips (the pre-paint script in the
 *  root layout covers first paint). */
export function PaperBrandSync() {
  React.useEffect(() => { applyPaperBrand(); return subscribePaperBrand(); }, []);
  return null;
}

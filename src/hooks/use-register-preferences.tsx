"use client";

import { useCurrentProfile } from "@/hooks/use-profile";
import { createContext,useContext,useEffect,useState,type ReactNode } from "react";

const PreferenceScope = createContext("");
export function RegisterPreferenceScopeProvider({ children }: { children: ReactNode }) {
  const { data: profile } = useCurrentProfile();
  const scope = profile?.churchId && profile.profileId ? `${encodeURIComponent(profile.churchId)}:${encodeURIComponent(profile.profileId)}` : "";
  return <PreferenceScope.Provider value={scope}>{children}</PreferenceScope.Provider>;
}

export interface RegisterPreferences {
  compactRows: boolean;
  compactColumns: boolean;
  widths: Record<string, number>;
  widthPreset: "narrow" | "auto" | "wide";
  hideSelection: boolean;
}
const defaults: RegisterPreferences = { compactRows: false, compactColumns: false, widths: {}, widthPreset: "auto", hideSelection: false };
/** Display-only preferences are isolated by church, account and register. No record data is stored. */
export function useRegisterPreferences(tableId: string) {
  const scope = useContext(PreferenceScope);
  const key = scope ? `belivrhq:register:v1:${scope}:${encodeURIComponent(tableId)}` : "";
  const [stored, setStored] = useState<{ key: string; value: RegisterPreferences }>({ key: "", value: defaults });
  useEffect(() => {
    let value = defaults;
    if (key) try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (raw && typeof raw === "object") {
        const input = raw as Partial<RegisterPreferences>;
        value = { compactRows: input.compactRows === true, compactColumns: input.compactColumns === true, hideSelection: input.hideSelection === true, widthPreset: input.widthPreset === "narrow" || input.widthPreset === "wide" ? input.widthPreset : "auto",
          widths: Object.fromEntries(Object.entries(input.widths && typeof input.widths === "object" ? input.widths : {}).filter(([, width]) => typeof width === "number" && Number.isFinite(width) && width >= 80 && width <= 600)) };
      }
    } catch { /* Restricted storage does not prevent register use. */ }
    setStored({ key, value });
  }, [key]);
  useEffect(() => {
    if (key && stored.key === key) try { localStorage.setItem(key, JSON.stringify(stored.value)); } catch { /* Use in-memory display state. */ }
  }, [key, stored]);
  const value = stored.key === key ? stored.value : defaults;
  function change(update: (previous: RegisterPreferences) => RegisterPreferences) {
    setStored(previous => {
      const next = update(previous.key === key ? previous.value : defaults);
      return { key, value: next };
    });
  }
  return { ...value, change };
}

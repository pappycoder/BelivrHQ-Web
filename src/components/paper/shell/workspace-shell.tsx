"use client";

import { PlanLimitDialog } from "@/components/billing/plan-limit-dialog";
import { BillingNotice } from "@/components/billing/billing-notice";
import { AppInstallBanner } from "@/components/install/app-install";
import { PermissionRouteGate } from "@/components/shared/permission-route-gate";
import { SupportChatTrigger } from "@/components/support/support-chat-trigger";
import { RegisterPageSurface } from "@/components/shared/register-page-surface";
import { TableColumnsProvider } from "@/contexts/table-columns-context";
import { RegisterPreferenceScopeProvider } from "@/hooks/use-register-preferences";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import * as React from "react";
import { CommandPalette } from "./command-palette";
import { ContextBar } from "./context-bar";
import { Inspector } from "./inspector";
import { InspectorProvider } from "./inspector-provider";
import { MobileNav } from "./mobile-nav";
import { NavRail } from "./nav-rail";
import { usePaperNav } from "./use-paper-nav";

/**
 * Abide "Dock + Stage" shell — replaces the fixed sidebar for all new
 * workspace routes. Permission and plan enforcement is unchanged: the same
 * `PermissionRouteGate` guards the stage content exactly as WorkspaceFrame
 * does for the legacy UI.
 */
export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const { areas } = usePaperNav();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <InspectorProvider>
      <PlanLimitDialog />
      <div
        data-paper-root
        data-workspace-shell
        className="grain-overlay min-h-dvh bg-background text-foreground"
      >
        <NavRail onOpenSearch={() => setSearchOpen(true)} areas={areas} />

        <div className="md:pl-[84px]">
          <ContextBar onOpenSearch={() => setSearchOpen(true)} />
          <main
            id="main-content"
            className="mx-auto w-full px-4 pb-28 pt-6 md:w-[90%] md:px-0 md:pb-20 md:pt-8"
          >
            <PermissionRouteGate>
              <BillingNotice expiredOnly />
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <RegisterPreferenceScopeProvider><TableColumnsProvider key={pathname}><RegisterPageSurface>{children}</RegisterPageSurface></TableColumnsProvider></RegisterPreferenceScopeProvider>
              </motion.div>
            </PermissionRouteGate>
          </main>
        </div>

        <Inspector />
        <SupportChatTrigger />
        <MobileNav areas={areas} />
        <AppInstallBanner />
        <CommandPalette
          open={searchOpen}
          onOpenChange={setSearchOpen}
          areas={areas}
        />
      </div>
    </InspectorProvider>
  );
}

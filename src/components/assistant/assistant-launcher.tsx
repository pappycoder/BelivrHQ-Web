"use client";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentProfile } from "@/hooks/use-profile";
import { usePermissions } from "@/hooks/use-permissions";
/** Opens the workspace assistant without creating a second conversation. */
export function AssistantLauncher({ compact = false }: { compact?: boolean }) {
  const { data: profile, isError } = useCurrentProfile();
  const { ready } = usePermissions();
  if (!ready || isError || profile?.status !== "active") return null;
  return <Button type="button" variant={compact ? "ghost" : "default"} size={compact ? "icon" : "default"}
    aria-label={compact ? "Open AI assistant" : "Ask BelivrHQ"} title="Ask BelivrHQ" onClick={() => window.dispatchEvent(new Event("belivrhq:open-assistant"))}
    className={compact ? "size-9 shrink-0 rounded-full text-primary" : "h-11 gap-2 rounded-xl px-5"}>
    <Bot className="size-5" aria-hidden="true" />{!compact && "Ask BelivrHQ"}
  </Button>;
}

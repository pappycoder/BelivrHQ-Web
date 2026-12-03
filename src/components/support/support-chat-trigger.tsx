"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AskBelivrHQ } from "@/components/assistant/ask-belivrhq";
/** Keep one conversation mounted; only delay the floating launcher. */
export function SupportChatTrigger() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  return <AskBelivrHQ launcher="floating" hideLauncher={!visible || pathname.startsWith("/support")} />;
}

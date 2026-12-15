"use client";
import { useState, type ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
export function CompactListSummary({ className, children, ...props }: ComponentProps<"div">) {
  const [expanded, setExpanded] = useState(false);
  return <div {...props} data-list-summary data-expanded={expanded} role="region" aria-label="Register summary" className={cn("compact-list-summary glass-disclosure", className)}>
    {children}<button type="button" className="summary-expand glass-disclosure-trigger" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><span>{expanded ? "Less" : "Summary"}</span><ChevronDown className="glass-disclosure-chevron" aria-hidden="true" /></button>
  </div>;
}

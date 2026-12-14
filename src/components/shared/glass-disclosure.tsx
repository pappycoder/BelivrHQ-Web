import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type GlassDisclosureProps = Omit<ComponentProps<"details">, "title"> & {
  title: ReactNode;
  contentClassName?: string;
};

/** Native disclosure preserves keyboard support, no-JS access and mounted content. */
export function GlassDisclosure({ title, children, className, contentClassName, ...props }: GlassDisclosureProps) {
  return (
    <details {...props} className={cn("glass-disclosure", className)}>
      <summary className="glass-disclosure-trigger">
        <span className="glass-disclosure-label">{title}</span>
        <ChevronDown className="glass-disclosure-chevron" aria-hidden="true" />
      </summary>
      <div className={cn("glass-disclosure-body", contentClassName)}>{children}</div>
    </details>
  );
}

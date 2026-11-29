import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Same internal header, divider and padded white surface as page form cards. */
export function FormSection({ title, description, children, className, ...props }: Omit<ComponentProps<"fieldset">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
}) {
  const headingId = useId();
  return (
    <fieldset {...props} aria-labelledby={props["aria-labelledby"] ?? headingId} data-form-section className={cn("paper-form-section min-w-0", className)}>
      <div data-form-section-header className="mb-3.5 space-y-0.5">
        <h2 id={headingId} className="font-display text-lg font-semibold leading-tight">{title}</h2>
        {description && <p className="text-sm leading-relaxed text-ink-soft">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

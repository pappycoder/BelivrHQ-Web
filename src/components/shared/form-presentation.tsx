"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AlertCircle } from "lucide-react";

/** A footer stays in its domain's React context while sharing the presenter's fixed action rail. */
export const FormPresentationContext = React.createContext<{
  footer: HTMLDivElement | null;
  body: React.RefObject<HTMLDivElement | null>;
  heading?: HTMLDivElement | null;
} | null>(null);

/** Present existing domain validation messages without adding or changing validation rules. */
export function FormErrorSummary({ body }: { body: React.RefObject<HTMLDivElement | null> }) {
  const [errors, setErrors] = React.useState<string[]>([]);
  React.useEffect(() => {
    const root = body.current;
    if (!root) return;
    const update = () => {
      const messages = [...new Set(Array.from(root.querySelectorAll('[data-slot="form-message"],p[role="alert"]'))
        .filter(node => !node.closest('[data-paper-error-summary]'))
        .map(node => node.textContent?.trim() || "").filter(Boolean))];
      setErrors(previous => JSON.stringify(previous) === JSON.stringify(messages) ? previous : messages);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [body]);
  if (!errors.length) return null;
  return <div data-paper-error-summary role="alert" aria-live="polite" className="paper-form-errors text-sm">
    <div className="flex items-start gap-2.5"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><div>
      <p className="font-semibold">Please review the following fields</p>
      <ul>{errors.map(message => <li key={message}>{message}</li>)}</ul>
    </div></div>
  </div>;
}

export function FormHeadingPortal({ children }: { children: React.ReactNode }) {
  const presentation = React.useContext(FormPresentationContext);
  return presentation?.heading ? createPortal(children, presentation.heading) : children;
}

export function FormFooterPortal({ children }: { children: React.ReactNode }) {
  const presentation = React.useContext(FormPresentationContext);
  const id = React.useId();
  React.useLayoutEffect(() => {
    if (!presentation?.footer) return;
    const form = presentation.body.current?.querySelector("form");
    if (!form) return;
    if (!form.id) form.id = `paper-form-${id}`;
    const buttons = presentation.footer.querySelectorAll<HTMLButtonElement>('button[type="submit"]');
    buttons.forEach(button => { if (!button.hasAttribute("form")) button.setAttribute("form", form.id); });
  });
  return presentation?.footer ? createPortal(children, presentation.footer) : children;
}

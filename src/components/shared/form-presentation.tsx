"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { notifyFormError } from "@/lib/form-errors";
import { toast } from "@/lib/toast";

/** A footer stays in its domain's React context while sharing the presenter's fixed action rail. */
export const FormPresentationContext = React.createContext<{
  footer: HTMLDivElement | null;
  body: React.RefObject<HTMLDivElement | null>;
  heading?: HTMLDivElement | null;
} | null>(null);

/** Legacy local-state validation uses the same dismissible toast as schema/native forms. */
export function FormErrorSummary({ body }: { body: React.RefObject<HTMLDivElement | null> }) {
  const notificationId = React.useId();
  React.useEffect(() => {
    const root = body.current;
    if (!root) return;
    let previous = "";
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const id = `form-validation-${notificationId}`;
    const update = (force = false) => {
      const messages = [...new Set(Array.from(root.querySelectorAll('p[role="alert"]:not([data-slot="form-message"]):not([data-form-validation-error])'))
        .filter(node => !node.closest('[data-bot-protection]'))
        .map(node => node.textContent?.trim() || "").filter(Boolean))];
      const key = messages.join("\n");
      if (!key) { previous = ""; toast.dismiss(id); return; }
      if (!force && key === previous) return;
      previous = key;
      const alreadyVisible = Array.from(document.querySelectorAll('[data-sonner-toast][data-type="error"]')).some(node => messages.every(message => node.textContent?.includes(message)));
      if (!alreadyVisible) notifyFormError(messages, id);
    };
    const onSubmit = () => {
      const timer = setTimeout(() => { timers.delete(timer); update(true); }, 0);
      timers.add(timer);
    };
    update();
    const observer = new MutationObserver(() => update());
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    root.addEventListener("submit", onSubmit, true);
    return () => { observer.disconnect(); root.removeEventListener("submit", onSubmit, true); timers.forEach(clearTimeout); toast.dismiss(id); };
  }, [body, notificationId]);
  return null;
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

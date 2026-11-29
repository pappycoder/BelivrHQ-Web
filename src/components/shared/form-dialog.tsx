"use client";

import * as React from "react";
import { DialogContent, DialogHeader, DialogController } from "@/components/ui/dialog";
import { FormErrorSummary, FormPresentationContext } from "./form-presentation";
import { X } from "lucide-react";
import { withConfirmedDiscard } from "@/hooks/use-unsaved-changes";
import { cn } from "@/lib/utils";

/** Supplied paper modal presentation. Domain providers, fields and save handlers remain intact. */
export function ModalForm({ className, children, isDirty, isPending, size = "md", onOpenAutoFocus, onEscapeKeyDown, onPointerDownOutside, ...props }: React.ComponentProps<typeof DialogContent> & { isDirty?: boolean; isPending?: boolean; size?: "sm" | "md" | "lg" }) {
  const body = React.useRef<HTMLDivElement>(null);
  const [footer, setFooter] = React.useState<HTMLDivElement | null>(null);
  const close = React.useContext(DialogController);
  const [dirty, setDirty] = React.useState(false);
  const interacted = React.useRef(false);
  const [confirm, setConfirm] = React.useState(false);
  const pending = () => isPending ?? (!!body.current?.querySelector('[aria-busy="true"]') || !!footer?.querySelector('[aria-busy="true"]') || /saving|creating|registering|recording|sending|submitting|uploading|processing/i.test(footer?.querySelector('button[type="submit"]:disabled')?.textContent || ""));
  const dismiss = () => { if (!pending()) withConfirmedDiscard(() => close?.(false)); };
  const changed = isDirty ?? dirty;
  const requestClose = () => { if (pending()) return; if (changed) setConfirm(true); else dismiss(); };
  const formSize = size;
  const parts = React.Children.toArray(children);
  const heading = parts.filter(part => React.isValidElement(part) && part.type === DialogHeader);
  const content = parts.filter(part => !heading.includes(part));
  return <DialogContent {...props} showCloseButton={false} onOpenAutoFocus={event => {
    onOpenAutoFocus?.(event);
    if (event.defaultPrevented) return;
    const field = Array.from(body.current?.querySelectorAll<HTMLElement>('input:not([type="hidden"]):not(:disabled),textarea:not(:disabled),select:not(:disabled),button[role="combobox"]:not(:disabled)') || []).find(control => control.getClientRects().length > 0);
    if (field) { event.preventDefault(); field.focus({preventScroll: true}); }
  }} onEscapeKeyDown={event => { onEscapeKeyDown?.(event); if (!event.defaultPrevented) { event.preventDefault(); requestClose(); } }} onPointerDownOutside={event => {
    const target = event.detail.originalEvent.target;
    if (target instanceof Element && target.closest('[data-sonner-toaster]')) { event.preventDefault(); return; }
    onPointerDownOutside?.(event); if (!event.defaultPrevented) { event.preventDefault(); requestClose(); } }} onPointerDownCapture={() => { interacted.current = true; }} onKeyDownCapture={() => { interacted.current = true; }} onInputCapture={() => setDirty(true)} onChangeCapture={() => { if (interacted.current) setDirty(true); }} onClickCapture={event => {
    const button = (event.target as HTMLElement).closest('button,a');
    if (button && /^(cancel|close)$/i.test(button.textContent?.trim() || "")) { event.preventDefault(); event.stopPropagation(); requestClose(); }
  }} data-form-dialog data-form-size={formSize} data-paper-form="modal" className={cn("min-w-0 grid-cols-[minmax(0,1fr)] sm:max-w-xl", className)}>
    <FormPresentationContext.Provider value={{ footer, body }}>
      {heading}
      <button type="button" data-paper-form-close aria-label="Close" onClick={requestClose}><X className="size-5" /></button>
      {confirm && <div data-paper-discard role="alert"><p className="text-sm font-medium">You have unsaved changes. Discard them and close?</p><div><button type="button" className="text-xs font-semibold" onClick={() => setConfirm(false)}>Keep editing</button><button type="button" className="text-xs font-semibold" data-discard onClick={dismiss}>Discard &amp; close</button></div></div>}
      <div ref={body} data-paper-form-body><FormErrorSummary body={body} />{content}</div>
      <div data-paper-form-action-rail><span className="text-xs font-medium" data-paper-dirty hidden={!changed}><i />Unsaved changes</span><div ref={setFooter} data-paper-form-footer /></div>
    </FormPresentationContext.Provider>
  </DialogContent>;
}

/** Compatibility entry point: all existing modal consumers use the same presenter. */
export function FormDialogContent(props: React.ComponentProps<typeof ModalForm>) {
  const legacySize = /max-w-\[(?:4\d\d|5[012]\d)px\]/.test(props.className || "") ? "sm" : /max-w-\[(?:5\d\d|600)px\]/.test(props.className || "") ? "md" : "lg";
  return <ModalForm {...props} size={props.size ?? legacySize} />;
}

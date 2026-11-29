"use client";

import { useDetailPresentation } from "@/components/details/detail-context";
import { useRef, useState, type ReactNode } from "react";
import { FormErrorSummary, FormPresentationContext } from "./form-presentation";
import { DiscardChangesDialog } from "./discard-changes-dialog";
import { withConfirmedDiscard } from "@/hooks/use-unsaved-changes";

/** The supplied page presentation; domain code supplies its real header, fields and actions. */
export function PageForm({ heading, navigation, footer, children, isDirty }: {
  isDirty?: boolean;
  heading?: ReactNode;
  navigation?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const detail = useDetailPresentation();
  const body = useRef<HTMLDivElement>(null);
  const [footerHost, setFooter] = useState<HTMLDivElement | null>(null);
  const [headingHost, setHeading] = useState<HTMLDivElement | null>(null);
  const [dirty, setDirty] = useState(false);
  const interacted = useRef(false);
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const confirmed = useRef(false);
  return <div data-detail-embedded-form={detail || undefined} data-paper-form="page" data-paper-form-dirty={(isDirty ?? dirty) || undefined} onPointerDownCapture={() => { interacted.current = true; }} onKeyDownCapture={() => { interacted.current = true; }} onInputCapture={() => setDirty(true)} onChangeCapture={() => { if (interacted.current) setDirty(true); }} onResetCapture={() => setDirty(false)} onClickCapture={event => {
    if (confirmed.current || !(isDirty ?? dirty)) return;
    const action = (event.target as HTMLElement).closest<HTMLButtonElement | HTMLAnchorElement>('a[href],button');
    if (!action || action.closest('[data-paper-discard],[data-form-step-navigation]') || (action instanceof HTMLAnchorElement && (action.target === '_blank' || action.hasAttribute('download'))) || (action instanceof HTMLButtonElement && !/^(cancel|close|back(?: .*)?)$/i.test(action.textContent?.trim() || ''))) return;
    event.preventDefault(); event.stopPropagation();
    setLeave(() => () => { confirmed.current = true; withConfirmedDiscard(() => action.click()); confirmed.current = false; });
  }}><FormPresentationContext.Provider value={{ body, footer: footerHost, heading: headingHost }}>
    <div data-paper-page-header><div ref={setHeading}>{heading}</div>{navigation}</div>
    <DiscardChangesDialog open={!!leave} onOpenChange={open => { if (!open) setLeave(null); }} onDiscard={() => { leave?.(); setLeave(null); }} description="Unsaved form changes will be lost. Leave this page?" actionLabel="Leave page" />
    <div ref={body} data-paper-page-content><FormErrorSummary body={body} />{children}</div>
    <div data-paper-page-footer ref={setFooter}><span className="text-xs font-medium" data-paper-dirty hidden={!(isDirty ?? dirty)}><i />Unsaved changes</span>{footer}</div>
  </FormPresentationContext.Provider></div>;
}

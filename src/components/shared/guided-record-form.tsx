"use client";

import * as React from "react";
import { useFormContext } from "react-hook-form";
import { Eye } from "lucide-react";
import { PageForm } from "./page-form";
import { FormFooterPortal, FormPresentationContext } from "./form-presentation";
import { ValidatedForm } from "@/components/ui/validated-form";
import { CreatePreviewSidebar } from "./create-preview";
import { DialogFooter } from "@/components/ui/dialog";
import { FormActions } from "./form-actions";

type Element = React.ReactElement<{children?: React.ReactNode; title?: React.ReactNode; "data-guided-review"?: boolean}>;
function elements(children:React.ReactNode): Element[] {return React.Children.toArray(children).filter(React.isValidElement) as Element[];}
function sectionTitle(node:React.ReactNode):string {return React.Children.toArray(node).map(item=>typeof item==="string"||typeof item==="number"?String(item):React.isValidElement<{children?:React.ReactNode}>(item)?sectionTitle(item.props.children):"").join("").trim();}
/** Keep every field mounted so schema validation, controlled inputs and unsaved state survive section changes. */
export function GuidedRecordForm({children, heading, onSubmit, ...props}: React.ComponentProps<typeof ValidatedForm> & { heading?: React.ReactNode }) {
  const presentation = React.useContext(FormPresentationContext);
  const domainForm = useFormContext();
  const formId = React.useId();
  const root=React.useRef<HTMLDivElement>(null);
  const [step,setStep]=React.useState(0);
  const [progress,setProgress]=React.useState({filled:0,total:0});
  const parts=elements(children), content=parts.find(part=>part.type==="div"), sidebar=parts.find(part=>part.type===CreatePreviewSidebar);
  const sectionParts=content?elements(content.props.children):parts.filter(part=>part!==sidebar&&part.type!==DialogFooter);
  const reviewFields=sectionParts.find(part=>part.props["data-guided-review"]!==undefined);
  const sections=sectionParts.filter(part=>part!==reviewFields);
  const sidebarParts=elements(sidebar?.props.children);
  const actions=sidebarParts.find(part=>part.type===FormActions)||parts.find(part=>part.type===DialogFooter);
  const visibleActions=actions;
  const read=React.useCallback(()=>{
    const form=root.current?.querySelector("form");if(!form)return;
    const controls=Array.from(form.querySelectorAll<HTMLElement>("input:not([type=hidden]):not([type=file]),textarea,select:not([aria-hidden=true]),button[role=combobox]"));
    const required=controls.filter(control=>!control.hasAttribute("disabled")&&(control.hasAttribute("required")||control.getAttribute("aria-required")==="true"));
    const value=(control:HTMLElement)=>{
      if(control instanceof HTMLSelectElement)return control.value?(control.selectedOptions[0]?.textContent||control.value):"";
      if(control instanceof HTMLInputElement&&["checkbox","radio"].includes(control.type))return control.checked?control.value:"";
      if(control instanceof HTMLInputElement||control instanceof HTMLTextAreaElement)return control.value;
      const native=(control.closest('[data-slot="form-item"]')||control.parentElement)?.querySelector("select");
      if(native&&["","__none__","none"].includes(native.value))return "";
      const text=control.textContent||"";
      return control.hasAttribute("data-placeholder")||/^(Not set|Select[ .…]|Link to a family)/i.test(text)?"":text;
    };
    const next={total:required.length,filled:required.filter(control=>value(control).trim()).length};
    setProgress(old=>old.total===next.total&&old.filled===next.filled?old:next);

  },[]);
  React.useEffect(()=>{read();const observer=new MutationObserver(read);if(root.current)observer.observe(root.current,{subtree:true,attributes:true,attributeFilter:["aria-invalid","data-placeholder","value"],childList:true});return()=>observer.disconnect();},[read]);
  const allSections = [...sections, ...(reviewFields ? [reviewFields] : [])];
  const go = (index: number, id?: string) => {
    setStep(index);
    requestAnimationFrame(() => {
      const target = id ? document.getElementById(id) : root.current?.querySelector<HTMLElement>(`[data-guided-step="${index}"]`);
      if (target) { target.scrollIntoView({behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start"}); if (id) target.focus(); }
    });
  };
  const contentNode = <div ref={root} className="guided-record" onSubmitCapture={() => setTimeout(read, 100)} onChangeCapture={read} onClickCapture={() => requestAnimationFrame(read)}>
    <ValidatedForm {...props} id={props.id || formId} className="guided-record-layout" onSubmit={event => { onSubmit?.(event); setTimeout(() => { read(); const invalid = root.current?.querySelector<HTMLElement>('[aria-invalid="true"]'); if (invalid) { invalid.scrollIntoView({block: "center"}); invalid.focus(); } }, 100); }}>
      {parts.filter(part => !!content && part !== content && part !== sidebar && part.type !== DialogFooter).map((part,index) => <div key={index} className="col-span-full">{part}</div>)}
      <div data-paper-page-fields>

        {allSections.map((section,index) => <div key={index} data-guided-step={index}>{section}</div>)}
      </div>
      {sidebar && <aside className="guided-record-summary" aria-label="Live record preview"><div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-soft"><Eye className="size-3.5"/>Live Preview</div>{sidebarParts.filter(part => part.type !== FormActions)}</aside>}
    </ValidatedForm>
  </div>;
  const footer = <div className="guided-record-footer">{visibleActions}</div>;
  if (presentation) return <>{contentNode}<FormFooterPortal>{footer}</FormFooterPortal></>;
  return <PageForm isDirty={domainForm?.formState.isDirty} heading={heading} navigation={<><div className="guided-progress"><span>Required fields: {progress.filled}/{progress.total} ({Math.round(progress.filled / Math.max(1,progress.total) * 100)}%)</span><progress aria-label="Required field completion" max={progress.total || 1} value={progress.filled}/></div><nav className="guided-record-nav" aria-label="Form sections">{allSections.map((section,index) => <button key={index} type="button" aria-current={step === index ? "step" : undefined} onClick={() => go(index)}><span>{String(index+1).padStart(2,"0")}.</span><strong>{sectionTitle(section.props.title) || "Additional details"}</strong></button>)}</nav></>} footer={footer}>{contentNode}</PageForm>;
}

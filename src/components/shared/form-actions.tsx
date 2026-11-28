"use client";
import { useContext, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { FormPreviewContext } from "./create-preview";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { FormFooterPortal, FormPresentationContext } from "./form-presentation";

/** Inline action rows in shared footers; stacked actions in standalone preview sidebars. */
export function FormActions({ className, children, ...props }: ComponentProps<"div">) {
  const openPreview = useContext(FormPreviewContext);
  const presentation = useContext(FormPresentationContext);
  return <FormFooterPortal><div {...props} data-form-actions className={cn("flex min-w-0 gap-2", presentation ? "flex-row flex-wrap items-center justify-end" : "flex-col", className)}>
    {openPreview && <Button data-mobile-preview type="button" variant="outline" className="lg:hidden" onClick={openPreview}><Eye className="size-4" />Preview</Button>}{children}
  </div></FormFooterPortal>;
}

"use client";
import { useContext, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { FormPreviewContext } from "./create-preview";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { FormFooterPortal } from "./form-presentation";

/** One wrapping action row, placed in the shared footer or beside its own inline form. */
export function FormActions({ className, children, placement = "footer", fullWidth = false, ...props }: ComponentProps<"div"> & { placement?: "footer" | "inline"; fullWidth?: boolean }) {
  const openPreview = useContext(FormPreviewContext);
  const row = <div {...props} data-form-actions data-form-actions-placement={placement} data-form-actions-full={fullWidth || undefined} className={cn("flex min-w-0 flex-row flex-wrap items-center justify-end gap-2", className)}>
    {openPreview && placement === "footer" && <Button data-mobile-preview type="button" variant="outline" className="lg:hidden" onClick={openPreview}><Eye className="size-4" />Preview</Button>}{children}
  </div>;
  return placement === "inline" ? row : <FormFooterPortal>{row}</FormFooterPortal>;
}

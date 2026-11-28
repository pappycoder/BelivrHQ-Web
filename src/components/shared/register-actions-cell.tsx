"use client";

import { Children, isValidElement, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import { RowActions } from "@/components/paper/primitives";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function hasActionMenu(children: ReactNode): boolean {
  return Children.toArray(children).some(child => isValidElement<{ children?: ReactNode; "data-register-action-menu"?: boolean }>(child) && (child.type === RowActions || child.props["data-register-action-menu"] === true || hasActionMenu(child.props.children)));
}

function hasContent(children: ReactNode): boolean {
  return Children.toArray(children).some(child => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return typeof child === "string" ? Boolean(child.trim()) : typeof child === "number";
    return child.type === "div" || child.type === "span" ? hasContent(child.props.children) : true;
  });
}

/** Horizontal dots for direct actions. Mark wrapped menus so their bulk-registration hooks stay mounted. */
export function RegisterActionsCell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (hasActionMenu(children)) return children;
  if (!hasContent(children)) return null;
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><button type="button" aria-label="Row actions" className="register-row-menu-trigger"><MoreHorizontal /></button></PopoverTrigger>
    <PopoverContent align="end" sideOffset={6} data-register-action-menu onClick={event => { if ((event.target as Element).closest("button:not(:disabled),a")) setOpen(false); }}>
      {children}
    </PopoverContent>
  </Popover>;
}

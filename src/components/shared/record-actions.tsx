"use client";
import { GlassDisclosure } from "@/components/shared/glass-disclosure";

import * as React from "react";
function hasActions(children: React.ReactNode): boolean {
  return React.Children.toArray(children).some(
    (child) =>
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      (child.type === React.Fragment ? hasActions(child.props.children) : true),
  );
}
/** Native disclosure keeps mutation triggers mounted for predictable focus return. */
export function RecordActions({ children, label = "Manage record" }: { children: React.ReactNode; label?: string }) {
  if (!hasActions(children)) return null;
  return (
    <GlassDisclosure  className="max-w-full" title={label}>

      <div
        role="group"
        aria-label="Record administration"
        className="mt-3 flex flex-wrap items-center gap-2"
      >
        {children}
      </div>
    </GlassDisclosure>
  );
}

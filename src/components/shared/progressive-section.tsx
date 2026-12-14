"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProgressiveSection({
  step,
  title,
  summary,
  open,
  completed,
  disabled,
  onOpen,
  children,
}: {
  step: number;
  title: string;
  summary?: React.ReactNode;
  open: boolean;
  completed?: boolean;
  disabled?: boolean;
  onOpen: () => void;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const reducedMotion = useReducedMotion();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (open && !wasOpen.current) {
      trigger.current?.focus({ preventScroll: true });
      trigger.current?.scrollIntoView({
        block: "nearest",
        behavior: reducedMotion ? "instant" : "smooth",
      });
    }
    wasOpen.current = open;
  }, [open, reducedMotion]);
  return (
    <section className="paper-card min-w-0 overflow-hidden rounded-2xl border border-line">
      <h2>
        <button
          ref={trigger}
          type="button"
          aria-label={title}
          aria-expanded={open}
          aria-controls={id}
          disabled={disabled}
          onClick={onOpen}
          className="flex w-full items-center gap-3 px-4 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50 sm:px-5"
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs",
              open || completed
                ? "border-brand/30 bg-brand-soft text-brand"
                : "border-line text-muted-foreground",
            )}
          >
            {completed && !open ? <Check className="size-3.5" /> : step}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{title}</span>
            {!open && summary && (
              <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                {summary}
              </span>
            )}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
              open && "rotate-180",
            )}
          />
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-line p-4 sm:p-5">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { AlertDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { discardConfirmationStore } from "@/hooks/use-unsaved-changes";

/** Shared, focused confirmation above page forms and already-open form dialogs. */
export function DiscardChangesDialog({ open, onOpenChange, onDiscard, description = "You have unsaved changes. Discard them and close?", actionLabel = "Discard & close" }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
  description?: string;
  actionLabel?: string;
}) {
  return <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    <AlertDialog.Portal>
      <AlertDialog.Overlay data-slot="alert-dialog-overlay" className="fixed inset-0 z-[2200] bg-black/50" />
      <AlertDialog.Content data-slot="alert-dialog-content" data-paper-root data-paper-discard className="fixed left-1/2 top-1/2 z-[2201] grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none sm:p-6" onEscapeKeyDown={event => event.stopPropagation()}>
        <div className="space-y-2">
          <AlertDialog.Title className="font-display text-xl font-semibold">Discard unsaved changes?</AlertDialog.Title>
          <AlertDialog.Description className="text-sm leading-relaxed text-muted-foreground">{description}</AlertDialog.Description>
        </div>
        <div data-form-actions className="flex flex-row flex-wrap justify-end gap-2.5">
          <AlertDialog.Cancel asChild><Button type="button" variant="outline">Keep editing</Button></AlertDialog.Cancel>
          <AlertDialog.Action asChild><Button type="button" data-discard onClick={onDiscard}>{actionLabel}</Button></AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}

/** Explicit cancel handlers and workspace navigation use the same confirmation. */
export function DiscardConfirmationHost() {
  const pending = useSyncExternalStore(discardConfirmationStore.subscribe, discardConfirmationStore.getSnapshot, () => null);
  return <DiscardChangesDialog open={!!pending} onOpenChange={open => { if (!open) discardConfirmationStore.resolve(false); }} onDiscard={() => discardConfirmationStore.resolve(true)} description="You have unsaved changes. Leaving will discard them." actionLabel="Discard changes" />;
}

"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { RegisterDisplayControls, type RegisterDisplayProps } from "./register-display-controls";

/** A selection replaces the reference toolbar; display controls join its right-hand side. */
export function RegisterTableToolbar({ visibleCount, selectedCount, allSelected, selectable = true, onToggleAll, onClearSelection, bulkActions, selectionExport, exportAction, ...display }: RegisterDisplayProps & {
  visibleCount: number; selectedCount: number; allSelected: boolean; selectable?: boolean;
  onToggleAll: () => void; onClearSelection: () => void;
  bulkActions?: ReactNode; selectionExport?: ReactNode; exportAction?: ReactNode;
}) {
  void visibleCount; void allSelected; void selectable; void onToggleAll;
  const root = useRef<HTMLDivElement>(null);
  const [owner, setOwner] = useState<string>();
  const [target, setTarget] = useState<Element | null>(null);
  const [headerTarget, setHeaderTarget] = useState<Element | null>(null);
  const [bulkTarget, setBulkTarget] = useState<Element | null>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const card = element.closest("[data-register-section-card]");
    const scope = card?.querySelector("[data-list-toolbar]") ? card : element.closest("main, [role=tabpanel], [data-slot=dialog-content]") ?? document.body;
    const update = () => {
      const toolbar = Array.from(scope.querySelectorAll<HTMLElement>("[data-list-toolbar][data-toolbar-id]")).filter(candidate => Boolean(candidate.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
      const id = toolbar?.dataset.toolbarId;
      setOwner(previous => previous === id ? previous : id);
      const destination = id ? Array.from(document.querySelectorAll("[data-register-display-target]")).find(node => node.getAttribute("data-register-display-target") === id) ?? null : null;
      const bulk = id ? Array.from(document.querySelectorAll("[data-register-bulk-target]")).find(node => node.getAttribute("data-register-bulk-target") === id) ?? null : null;
      setTarget(previous => previous === destination ? previous : destination);
      setBulkTarget(previous => previous === bulk ? previous : bulk);
    };
    const header = element.closest("[data-register-section-card]")?.querySelector("[data-register-local-header-tools]") ?? element.closest("[data-unified-register]")?.querySelector("[data-register-fallback-header-tools]") ?? null;
    setHeaderTarget(header);
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  const selection = selectedCount > 0 ? <div className="register-bulk-bar"><div><span className="register-selection-count" role="status"><Check />{selectedCount} selected</span><button type="button" className="register-clear-selection" onClick={onClearSelection}>Clear selection</button></div><div>{bulkActions}{selectionExport}</div></div> : null;
  return <div ref={root} data-export-ignore data-register-toolbar data-display-owner={owner} className={owner ? "register-toolbar-provider" : "register-local-toolbar"}>
    {target ? createPortal(<RegisterDisplayControls {...display} />, target) : !owner && <RegisterDisplayControls {...display} />}
    {bulkTarget ? createPortal(selection, bulkTarget) : selection}
    {headerTarget ? createPortal(exportAction, headerTarget) : exportAction}
  </div>;
}

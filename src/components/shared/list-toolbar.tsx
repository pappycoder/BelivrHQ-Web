"use client";

import { SearchField, SortDirectionToggle, ViewToggle } from "@/components/paper/primitives";
import { Select, SelectTrigger } from "@/components/ui/select";
import { useRegisteredListFilters } from "@/hooks/use-list-filter-state";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";
import { Children, Fragment, cloneElement, isValidElement, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { compactFilterChoices } from "./list-filter-choices";
import { useRegisterSurface } from "./register-page-surface";
import { SavedListViews } from "./saved-list-views";

type ControlProps = { children?: ReactNode; "aria-label"?: string; value?: unknown };
function partition(tree: ReactNode) {
  const result = { search: [] as ReactNode[], filters: [] as ReactNode[], sort: [] as ReactNode[], view: [] as ReactNode[] };
  function visit(children: ReactNode): ReactNode[] {
    return Children.toArray(children).flatMap<ReactNode>(node => {
      if (!isValidElement<ControlProps>(node)) return node == null ? [] : [node];
      if (node.type === SearchField) { result.search.push(node); return []; }
      if (node.type === ViewToggle) { result.view.push(node); return []; }
      if (node.type === SortDirectionToggle) { result.sort.push(node); return []; }
      if (node.type === Select) {
        const trigger = Children.toArray(node.props.children).find(child => isValidElement(child) && child.type === SelectTrigger);
        const name = isValidElement<ControlProps>(trigger) ? trigger.props["aria-label"] : "";
        if (/^sort/i.test(name ?? "")) { result.sort.push(node); return []; }
        return [<span key={node.key} data-register-filter-active={Boolean(node.props.value && !["all", "any", ""].includes(String(node.props.value)))}>{node}</span>];
      }
      if (node.type === "select" && /^sort/i.test(node.props["aria-label"] ?? "")) { result.sort.push(node); return []; }
      if (node.type === Fragment) return visit(node.props.children);
      if (node.type === "div" || node.type === "span") {
        const nested = visit(node.props.children);
        return nested.length ? [cloneElement(node, { children: nested })] : [];
      }
      return [node];
    });
  }
  result.filters = visit(tree);
  return result;
}

/** Reference layout: persistent search and inline filters, paired sort, separate Display and Columns menus. */
export function ListToolbar({ search, controls, children, className, inlineFilters = false, filterLabel, activeFilterCount, onResetFilters, ...props }: ComponentProps<"div"> & {
  search?: ReactNode; controls?: ReactNode; inlineFilters?: boolean; filterLabel?: string; activeFilterCount?: number; onResetFilters?: () => void;
}) {
  const toolbarId = useId();
  const root = useRef<HTMLDivElement>(null);
  const surface = useRegisterSurface();
  const [localHeader, setLocalHeader] = useState<Element | null>(null);
  useEffect(() => { setLocalHeader(root.current?.closest("[data-register-section-card]")?.querySelector("[data-register-local-header-tools]") ?? null); }, []);
  const viewHost = localHeader ?? surface?.headerHost;
  const registered = useRegisteredListFilters();
  const active = activeFilterCount ?? registered.active;
  const reset = onResetFilters ?? registered.reset;
  const parts = partition(<>{children}{controls}</>);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== "/" || (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true]"))) return;
      const input = root.current?.querySelector<HTMLInputElement>("[data-register-search] input");
      if (input) { event.preventDefault(); input.focus(); }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const views = <>{parts.view}</>;
  if (inlineFilters) return <div ref={root} data-list-toolbar className={cn("paper-card flex flex-wrap items-center gap-2 rounded-xl p-3", className)} {...props}>{search}{parts.search}{compactFilterChoices(parts.filters, filterLabel)}{parts.sort}{views}<SavedListViews /></div>;
  return <div ref={root} data-list-toolbar data-register-controls data-toolbar-id={toolbarId} className={cn("register-reference-toolbar", className)} {...props}>
    <div data-register-standard>
      <div data-register-filter-row>
        {(search || parts.search.length > 0) && <div data-register-search>{search}{parts.search}<kbd>/</kbd></div>}
        <div data-list-filters>{compactFilterChoices(parts.filters, filterLabel)}</div>
        {active > 0 && <button type="button" data-register-reset onClick={reset} aria-label="Clear filters"><RotateCcw /><span>Reset ({active})</span></button>}
      </div>
      <div data-register-tool-row>
        {parts.sort.length > 0 && <div data-register-sort>{parts.sort}</div>}
        <div data-register-display-target={toolbarId} />
        {!viewHost && views}
      </div>
    </div>
    <div data-register-bulk-target={toolbarId} />
    {viewHost && createPortal(views, viewHost)}
  </div>;
}

"use client";

import type { TableColumn } from "@/contexts/table-columns-context";
import { Columns3, Lock, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface RegisterDisplayProps {
  columns: TableColumn[];
  hidden: string[];
  onHiddenChange: (ids: string[]) => void;
  view: { compactRows: boolean; compactColumns: boolean; onRowsChange: (value: boolean) => void; onColumnsChange: (value: boolean) => void };
  onWidthChange: (ids: string[], size: "compact" | "expanded") => void;
  widthPreset?: "narrow" | "auto" | "wide";
  onWidthPresetChange?: (preset: "narrow" | "auto" | "wide") => void;
  onResetWidths?: () => void;
  selectionEnabled?: boolean;
  onSelectionEnabledChange?: (enabled: boolean) => void;
}

/** Matches the supplied design: density and columns are separate, compact anchored popovers. */
export function RegisterDisplayControls({ columns, hidden, onHiddenChange, view, widthPreset = "auto", onWidthPresetChange, onResetWidths, selectionEnabled, onSelectionEnabledChange }: RegisterDisplayProps) {
  const [open, setOpen] = useState<"display" | "columns" | null>(null);
  const [query, setQuery] = useState("");
  const choices = columns.filter(column => column.label && !/^(manage|actions?|options?)$/i.test(column.label));
  const matches = (column: TableColumn) => column.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const visible = choices.filter(column => !hidden.includes(column.id) || !column.hideable).length;
  function option(column: TableColumn) {
    return <label className="register-column-option" key={column.id} data-fixed={!column.hideable}>
      <input type="checkbox" aria-label={column.label} disabled={!column.hideable} checked={!column.hideable || !hidden.includes(column.id)} onChange={event => onHiddenChange(event.target.checked ? hidden.filter(id => id !== column.id) : [...hidden, column.id])} />
      <span>{column.label}</span>
      {!column.hideable && <small><Lock />Pinned</small>}
      {column.defaultHidden && <small className="register-field-label">Field</small>}
    </label>;
  }
  return <div className="register-display-tools">
    <Popover open={open === "display"} onOpenChange={value => setOpen(value ? "display" : null)}>
      <PopoverTrigger asChild><button type="button" className="register-tool-button" data-active={open === "display" || view.compactRows || view.compactColumns || widthPreset !== "auto"}><SlidersHorizontal />Display</button></PopoverTrigger>
      <PopoverContent data-register-popover="display" align="end" sideOffset={6}>
        <header><h3>Table Display &amp; Density</h3><button type="button" aria-label="Close display options" onClick={() => setOpen(null)}><X /></button></header>
        <div className="register-display-group"><h4>Row Density</h4><div className="register-segments"><button type="button" aria-pressed={!view.compactRows} onClick={() => view.onRowsChange(false)}>Comfortable</button><button type="button" aria-pressed={view.compactRows} onClick={() => view.onRowsChange(true)}>Compact Rows</button></div></div>
        <div className="register-display-group"><h4>Column Spacing</h4><div className="register-segments"><button type="button" aria-pressed={!view.compactColumns} onClick={() => view.onColumnsChange(false)}>Standard</button><button type="button" aria-pressed={view.compactColumns} onClick={() => view.onColumnsChange(true)}>Compact Cols</button></div></div>
        <div className="register-display-group"><div className="register-group-heading"><h4>Column Width Scale</h4>{onResetWidths && <button type="button" onClick={onResetWidths}>Reset dragged</button>}</div><div className="register-segments register-segments-three">{(["narrow", "auto", "wide"] as const).map(preset => <button key={preset} type="button" aria-pressed={widthPreset === preset} onClick={() => onWidthPresetChange?.(preset)}>{preset}</button>)}</div></div>
        {onSelectionEnabledChange && <div className="register-selection-option"><div>Row Selection Checkboxes<small>Toggle off for read-only registers</small></div><button type="button" role="switch" aria-label="Row Selection Checkboxes" aria-checked={selectionEnabled} onClick={() => onSelectionEnabledChange(!selectionEnabled)}><span /></button></div>}
      </PopoverContent>
    </Popover>
    <Popover open={open === "columns"} onOpenChange={value => { setOpen(value ? "columns" : null); if (!value) setQuery(""); }}>
      <PopoverTrigger asChild><button type="button" className="register-tool-button" data-active={open === "columns"}><Columns3 />Columns<span className="register-column-count">{visible}</span></button></PopoverTrigger>
      <PopoverContent data-register-popover="columns" align="end" sideOffset={6}>
        <header><h3>Manage Columns &amp; Fields</h3><button type="button" aria-label="Close column management" onClick={() => setOpen(null)}><X /></button></header>
        <div className="register-column-search"><Search /><input type="search" aria-label="Find columns" placeholder="Find column or extra field..." value={query} onChange={event => setQuery(event.target.value)} /></div>
        <div className="register-column-list">
          <section><h4>Core Register Columns</h4>{choices.filter(column => !column.defaultHidden && matches(column)).map(option)}</section>
          {choices.some(column => column.defaultHidden && matches(column)) && <section className="register-extra-fields"><h4>Extra Record Fields <span>Custom attributes</span></h4>{choices.filter(column => column.defaultHidden && matches(column)).map(option)}</section>}
          {columns.some(column => /^(manage|actions?|options?)$/i.test(column.label)) && <div className="register-pinned-actions"><Lock /><span>Row Actions Column</span><small>Pinned Right</small></div>}
          {!choices.some(matches) && <p>No columns match your search.</p>}
        </div>
        <footer><button type="button" onClick={() => onHiddenChange(columns.filter(column => column.hideable && column.defaultHidden).map(column => column.id))}><RotateCcw />Restore defaults</button><button type="button" onClick={() => onHiddenChange([])}>Show all ({choices.length})</button></footer>
      </PopoverContent>
    </Popover>
  </div>;
}

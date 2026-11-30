"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { BulkRegistryContext,BulkRowContext,type BulkRowRegistration } from "@/contexts/list-bulk-context";
import { useTableColumns } from "@/contexts/table-columns-context";
import { useRegisterPreferences } from "@/hooks/use-register-preferences";
import { inferRecordType,recordFieldColumns,recordFieldText,recordFieldValue } from "@/lib/record-fields";
import { useRegisterCount, useRegisterSurface } from "./register-page-surface";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { AlertCircle,ArrowDown,ArrowUp,Inbox,SearchX } from "lucide-react";
import * as React from "react";
import { BulkManage } from "./bulk-manage";
import { RegisterActionsCell } from "./register-actions-cell";
import { ListPaginationFooter } from "./list-pagination";
import { ListToolbar } from "./list-toolbar";
import { LoadingState } from "./loading-state";
import { pruneRegisterSelection,registerPage,registerRows,type RegisterFilter,type RegisterQuery,type RegisterSort } from "./register-model";
import { RegisterTableToolbar } from "./register-table-toolbar";
import { VisibleDataExport } from "./visible-data-export";

export interface RegisterColumn<T> {
  id: string;
  label: string;
  header?: React.ReactNode;
  cell: (record: T) => React.ReactNode;
  value?: (record: T) => unknown;
  fixed?: "left" | "right";
  defaultHidden?: boolean;
  hideable?: boolean;
  extra?: boolean;
  exportKeys?: string[];
  width?: number;
  align?: "left" | "center" | "right";
  valueType?: "text" | "number" | "currency";
  headerProps?: React.ComponentProps<"th">;
  cellProps?: (record: T) => React.ComponentProps<"td">;
}
export type RegisterPagination = {
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
} & ({ mode: "client"; totalCount?: never } | { mode: "server"; totalCount: number });
export interface UnifiedRegisterTableProps<T> {
  tableId: string;
  label?: string;
  records: readonly T[];
  columns: readonly RegisterColumn<T>[];
  /** Discover authorized secondary record values as opt-in columns. */
  extraFields?: boolean;
  recordId: (record: T) => string;
  recordLabel?: (record: T) => string;
  rowProps?: (record: T) => React.ComponentProps<"tr">;
  selectable?: boolean;
  /** Server mode delegates all query operations to the owning API hook. */
  mode?: "client" | "server";
  query?: RegisterQuery;
  onSearchChange?: (search: string) => void;
  searchDebounceMs?: number;
  onFilterChange?: (filters: RegisterQuery["filters"]) => void;
  onSortChange?: (sort: RegisterSort) => void;
  filters?: readonly RegisterFilter<T>[];
  pagination?: RegisterPagination;
  loading?: boolean;
  error?: React.ReactNode;
  hasActiveFilters?: boolean;
  onReset?: () => void;
  onRetry?: () => void;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
  caption?: React.ReactNode;
  className?: string;
  tableClassName?: string;
  minWidth?: number;
  pinIdentityOnMobile?: boolean;
  embedded?: boolean;
  exportable?: boolean;
  /** Permission-gated, complete filtered export supplied by the module. */
  fullExport?: React.ReactNode;
  bulkActions?: (selected: readonly T[], clear: () => void) => React.ReactNode;
  renderCard?: (record: T) => React.ReactNode;
  view?: "table" | "card";
  onViewChange?: (view: "table" | "card") => void;
}

/** The only interactive register renderer. Adapters supply schemas and retain domain handlers. */
export function UnifiedRegisterTable<T>({
  tableId, label = "Records", records, columns: providedColumns, extraFields, recordId, recordLabel, rowProps,
  selectable: allowSelection = true, mode = "client", query = { search: "", filters: {} },
  onSearchChange, searchDebounceMs, onFilterChange, onSortChange, filters = [], pagination,
  loading, error, hasActiveFilters, onReset, onRetry, empty, footer, caption,
  className, tableClassName, minWidth, pinIdentityOnMobile = true, embedded, exportable, fullExport, bulkActions,
  renderCard, view = "table", onViewChange,
}: UnifiedRegisterTableProps<T>) {
  const root = React.useRef<HTMLDivElement>(null);
  const scroll = React.useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = React.useState(0);
  const [edges, setEdges] = React.useState({ left: false, right: false });
  const [selected, setSelected] = React.useState<string[]>([]);
  const preferences = useRegisterPreferences(tableId);
  const { compactRows, compactColumns, widths, widthPreset, hideSelection } = preferences;
  const selectable = allowSelection && !hideSelection;
  const surface = useRegisterSurface();
  const [hasExternalFooter, setHasExternalFooter] = React.useState(true);
  const [sectionCountHost, setSectionCountHost] = React.useState<Element | null>(null);
  const setCompactRows = (value: boolean) => preferences.change(previous => ({ ...previous, compactRows: value }));
  const setCompactColumns = (value: boolean) => preferences.change(previous => ({ ...previous, compactColumns: value }));
  const setWidths = (update: (previous: Record<string, number>) => Record<string, number>) => preferences.change(previous => ({ ...previous, widths: update(previous.widths) }));
  const [bulkRows, setBulkRows] = React.useState<Record<string, BulkRowRegistration>>({});
  const register = React.useCallback((id: string, row: BulkRowRegistration) => {
    setBulkRows(previous => ({ ...previous, [id]: row }));
    return () => setBulkRows(previous => { const next = { ...previous }; delete next[id]; return next; });
  }, []);
  const registry = React.useMemo(() => ({ register }), [register]);
  const extraColumns: RegisterColumn<T>[] = extraFields ? recordFieldColumns(records.filter(record => record !== null && typeof record === "object") as object[], { recordType: inferRecordType(tableId), existingLabels: providedColumns.map(column => column.label) }).map(column => ({
    id: column.id, label: column.label, extra: true, width: 180,
    cell: record => recordFieldText(recordFieldValue(record as object, column.path)),
    value: record => recordFieldValue(record as object, column.path),
  })) : [];
  const columns = [...providedColumns.filter(column => column.fixed !== "right"), ...extraColumns, ...providedColumns.filter(column => column.fixed === "right")];
  const identity = columns.find(column => column.fixed === "left") ?? columns.find(column => column.fixed !== "right");
  const declared = columns.map(column => ({ id: column.id, label: column.label, hideable: column.id !== identity?.id && !column.fixed && column.hideable !== false, defaultHidden: column.defaultHidden ?? column.extra, exportKeys: column.exportKeys }));
  const state = useTableColumns(tableId, declared);
  const activeColumns = columns.filter(column => !state.hidden.includes(column.id) || !declared.find(item => item.id === column.id)?.hideable);
  const client = (pagination?.mode ?? mode) === "client";
  const filtered = client ? registerRows(records, columns, filters, query) : [...records];
  const paging = pagination ? registerPage(pagination.page, pagination.pageSize, client ? filtered.length : pagination.totalCount ?? records.length) : undefined;
  const visible = paging && client ? filtered.slice((paging.page - 1) * paging.pageSize, paging.page * paging.pageSize) : filtered;
  const ids = visible.map(recordId);
  useRegisterCount(paging?.totalCount ?? filtered.length, pagination ? 2 : 1, root);
  React.useEffect(() => {
    const host = root.current?.closest("[data-register-section-card]")?.querySelector("[data-register-section-count]") ?? null;
    setSectionCountHost(host);
  }, []);
  React.useEffect(() => {
    if (pagination || !root.current) return;
    const element = root.current;
    const scope = element.closest("[data-register-section-card], [data-register-page], [role=tabpanel], [data-slot=dialog-content]") ?? element.parentElement ?? element;
    const update = () => {
      const exists = Array.from(scope.querySelectorAll(".register-pagination")).some(node => !node.closest("[data-register-summary-footer]"));
      setHasExternalFooter(previous => previous === exists ? previous : exists);
    };
    update();
    const observer = new MutationObserver(update); observer.observe(scope, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pagination]);
  // Prune synchronously as well as committing state: stale IDs never reach actions/exports.
  const selectedIds = pruneRegisterSelection(selected, loading || error ? [] : ids);
  const signature = JSON.stringify(ids);
  React.useEffect(() => { setSelected(previous => {
    const next = pruneRegisterSelection(previous, JSON.parse(signature));
    return next.length === previous.length ? previous : next;
  }); }, [signature]);
  const allSelected = ids.length > 0 && ids.every(id => selectedIds.includes(id));
  const toggleAll = () => setSelected(allSelected ? [] : ids);
  const clear = () => setSelected([]);
  const selectedRows = visible.filter(record => selectedIds.includes(recordId(record)));
  const filteredState = hasActiveFilters ?? Boolean(query.search.trim() || Object.values(query.filters).some(Boolean));
  const pageChange = pagination?.onPageChange;
  const [searchDraft, setSearchDraft] = React.useState(query.search);
  const searchHandlers = React.useRef({ onSearchChange, pageChange });
  searchHandlers.current = { onSearchChange, pageChange };
  const searchDelay = searchDebounceMs ?? (client ? 0 : 250);
  React.useEffect(() => { setSearchDraft(query.search); }, [query.search]);
  React.useEffect(() => {
    if (searchDraft === query.search || !searchHandlers.current.onSearchChange) return;
    const timer = setTimeout(() => { searchHandlers.current.onSearchChange?.(searchDraft); searchHandlers.current.pageChange?.(1); }, searchDelay);
    return () => clearTimeout(timer);
  }, [searchDraft, query.search, searchDelay]);
  const safePage = paging?.page;
  const requestedPage = pagination?.page;
  const hiddenSignature = state.hidden.join(",");
  const widthSignature = JSON.stringify(widths);
  React.useEffect(() => {
    if (!loading && safePage !== undefined && safePage !== requestedPage) pageChange?.(safePage);
  }, [safePage, requestedPage, pageChange, loading]);
  React.useEffect(() => {
    const element = scroll.current;
    if (!element) return;
    const update = () => {
      setViewportWidth(previous => previous === element.clientWidth ? previous : element.clientWidth);
      const next = { left: element.scrollLeft > 1, right: element.scrollWidth - element.clientWidth - element.scrollLeft > 1 };
      setEdges(previous => previous.left === next.left && previous.right === next.right ? previous : next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    element.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [signature, hiddenSignature, compactColumns, widthSignature, view, loading, error]);
  const resetPage = () => pageChange?.(1);
  const controls = <>
    {onSortChange && <label className="list-drawer-field"><span>Sort by</span><select aria-label="Sort field" value={query.sort?.field ?? ""} onChange={event => { onSortChange({ field: event.target.value, direction: query.sort?.direction ?? "asc" }); resetPage(); }}><option value="" disabled>Choose field</option>{columns.filter(column => column.value && column.fixed !== "right").map(column => <option key={column.id} value={column.id}>{column.label}</option>)}</select></label>}
    {onSortChange && query.sort && <Button variant="outline" size="sm" aria-label="Toggle sort direction" onClick={() => { onSortChange({ field: query.sort!.field, direction: query.sort!.direction === "asc" ? "desc" : "asc" }); resetPage(); }}>{query.sort.direction === "asc" ? <ArrowUp /> : <ArrowDown />}{query.sort.direction === "asc" ? "Ascending" : "Descending"}</Button>}
    {renderCard && onViewChange && <div role="group" aria-label="Register view">{(["table", "card"] as const).map(value => <Button key={value} size="sm" variant={view === value ? "default" : "outline"} aria-pressed={view === value} onClick={() => onViewChange(value)}>{value === "table" ? "Table" : "Cards"}</Button>)}</div>}
  </>;
  function width(column: RegisterColumn<T>) {
    // Keep the larger Actions heading inside its pinned cell at every density.
    if (column.fixed === "right") return Math.max(72, column.width ?? 72);
    const scale = widthPreset === "narrow" ? .84 : widthPreset === "wide" ? 1.24 : 1;
    const requested = widths[column.id] ?? Math.round((column.width ?? 165) * scale);
    return pinIdentityOnMobile && column.id === identity?.id && viewportWidth > 0 && viewportWidth < 640 ? Math.min(requested, Math.max(110, Math.floor(viewportWidth * .42))) : requested;
  }
  const resizeCleanup = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => () => resizeCleanup.current?.(), []);
  function startResize(event: React.PointerEvent, id: string, currentWidth: number) {
    event.preventDefault(); event.stopPropagation(); resizeCleanup.current?.();
    const start = event.clientX;
    const move = (next: PointerEvent) => setWidths(previous => ({ ...previous, [id]: Math.max(105, Math.min(440, currentWidth + next.clientX - start)) }));
    const done = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", done); resizeCleanup.current = undefined; };
    resizeCleanup.current = done; window.addEventListener("pointermove", move); window.addEventListener("pointerup", done);
  }
  const fixedColumnWidth = (selectable ? 44 : 0) + activeColumns.filter(column => Boolean(column.fixed) || widths[column.id] !== undefined).reduce((total, column) => total + width(column), 0);
  const flexibleColumnWidth = activeColumns.filter(column => !column.fixed && widths[column.id] === undefined).reduce((total, column) => total + width(column), 0);
  function columnStyle(column: RegisterColumn<T>): React.CSSProperties {
    if (Boolean(column.fixed) || widths[column.id] !== undefined || !flexibleColumnWidth) return { width: width(column) };
    const fraction = width(column) / flexibleColumnWidth;
    return { width: `calc(${fraction * 100}% - ${fixedColumnWidth * fraction}px)` };
  }
  function alignment(column: RegisterColumn<T>): "left" | "center" | "right" {
    const requested = column.align ?? column.headerProps?.style?.textAlign;
    if (requested === "right" || requested === "end") return "right";
    if (requested === "center") return "center";
    if (requested === "left" || requested === "start") return "left";
    return column.fixed === "right" ? "right" : "left";
  }
  function pin(column: RegisterColumn<T>, header = false): React.CSSProperties {
    if (!column.label && !selectable) return { position: "sticky", left: 0, zIndex: header ? 4 : 2 };
    if (column.id === identity?.id && !pinIdentityOnMobile && viewportWidth > 0 && viewportWidth < 640) return {};
    if (column.id === identity?.id) return { position: "sticky", left: selectable ? 44 : (activeColumns[0]?.label === "" ? width(activeColumns[0]) : 0), zIndex: header ? 4 : 2 };
    if (column.fixed === "right") return { position: "sticky", right: activeColumns.filter(item => item.fixed === "right").slice(activeColumns.filter(item => item.fixed === "right").findIndex(item => item.id === column.id) + 1).reduce((total, item) => total + width(item), 0), zIndex: header ? 4 : 2 };
    return {};
  }
  return <BulkRegistryContext.Provider value={registry}><div ref={root} data-register-table data-unified-register data-list-table={tableId} data-embedded={embedded || undefined} data-compact-rows={compactRows} data-compact-columns={compactColumns} className={cn("min-w-0 w-full overflow-hidden", className)}>
    <div data-register-fallback-header><div><h2>{label}</h2><span data-register-count>{(paging?.totalCount ?? filtered.length).toLocaleString()} {(paging?.totalCount ?? filtered.length) === 1 ? "record" : "records"}</span></div><div data-register-fallback-header-tools /></div>
    {sectionCountHost && !surface && createPortal(<span data-register-count>{(paging?.totalCount ?? filtered.length).toLocaleString()} {(paging?.totalCount ?? filtered.length) === 1 ? "record" : "records"}</span>, sectionCountHost)}
    {(onSearchChange || onFilterChange || onSortChange || renderCard) && <ListToolbar search={onSearchChange && <Input aria-label={`Search ${label}`} placeholder={`Search ${label.toLowerCase()}…`} value={searchDraft} onChange={event => setSearchDraft(event.target.value)} />} controls={controls} activeFilterCount={Number(Boolean(query.search.trim())) + Object.values(query.filters).filter(Boolean).length} onResetFilters={onReset}>
      {filters.map(filter => <label className="list-drawer-field" key={filter.id}><span>{filter.label}</span><select aria-label={filter.label} value={query.filters[filter.id] ?? ""} onChange={event => { onFilterChange?.({ ...query.filters, [filter.id]: event.target.value }); resetPage(); }}><option value="">All</option>{filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}
    </ListToolbar>}
    <RegisterTableToolbar visibleCount={loading || error ? 0 : visible.length} selectedCount={selectedIds.length} allSelected={allSelected} selectable={selectable && !loading && !error} onToggleAll={toggleAll} onClearSelection={clear}
      bulkActions={<>{bulkActions?.(selectedRows, clear)}<BulkManage selected={selectedIds} rows={bulkRows} onResolved={resolved => setSelected(previous => previous.filter(id => !resolved.includes(id)))} /></>}
      selectionExport={<VisibleDataExport getRoot={() => root.current} selectedOnly label="Export selected rows" />}
      exportAction={fullExport ?? (exportable ? <VisibleDataExport getRoot={() => root.current} /> : undefined)} columns={state.columns} hidden={state.hidden} onHiddenChange={state.setHidden}
      view={{ compactRows, compactColumns, onRowsChange: setCompactRows, onColumnsChange: setCompactColumns }}
      onWidthChange={(columnIds, size) => setWidths(previous => ({ ...previous, ...Object.fromEntries(columnIds.map(id => [id, size === "compact" ? 130 : 240])) }))}
      widthPreset={widthPreset} onWidthPresetChange={value => preferences.change(previous => ({ ...previous, widthPreset: value }))}
      onResetWidths={Object.keys(widths).length ? () => setWidths(() => ({})) : undefined}
      selectionEnabled={selectable} onSelectionEnabledChange={allowSelection ? enabled => { preferences.change(previous => ({ ...previous, hideSelection: !enabled })); clear(); } : undefined} />
    {loading ? <LoadingState label="Loading records" variant="table" /> : error ? <div role="alert" className="space-y-3 p-8 text-center"><AlertCircle className="mx-auto size-6" /><div>{error}</div>{onRetry && <Button variant="outline" onClick={onRetry}>Retry</Button>}</div> : !visible.length ? <div role="status" data-register-state={filteredState ? "no-results" : "empty"} className="space-y-3 p-8 text-center text-ink-soft">{filteredState ? <SearchX className="mx-auto size-7" /> : <Inbox className="mx-auto size-7" />}{empty ?? <p>{filteredState ? "No results match your search or filters." : "No records in this register yet."}</p>}{filteredState && onReset && <Button variant="outline" onClick={onReset}>Clear filters</Button>}</div> : view === "card" && renderCard ? <div data-register-cards aria-label={label} className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map(record => <BulkRowContext.Provider key={recordId(record)} value={{ id: recordId(record), name: recordLabel?.(record) ?? recordId(record) }}><div data-register-card-row data-row-selected={selectedIds.includes(recordId(record))} className="rounded-xl border border-line p-3">{selectable && <Checkbox aria-label={`Select ${recordLabel?.(record) ?? recordId(record)}`} checked={selectedIds.includes(recordId(record))} onCheckedChange={() => setSelected(previous => previous.includes(recordId(record)) ? previous.filter(id => id !== recordId(record)) : [...previous, recordId(record)])} />}{renderCard(record)}</div></BulkRowContext.Provider>)}</div> :
    <div ref={scroll} data-slot="table-container" data-list-scroll data-scroll-left={edges.left} data-scroll-right={edges.right} role="region" aria-label={`Scrollable ${label} table`} tabIndex={0} className="relative w-full overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50">
      <table data-slot="table" data-compact-rows={compactRows} data-compact-columns={compactColumns} aria-label={label} className={cn("w-full border-collapse text-sm", tableClassName)} style={{ minWidth: Math.max(minWidth ?? 0, activeColumns.reduce((total, column) => total + width(column), selectable ? 44 : 0)), tableLayout: "fixed" }}>
        {caption && <caption>{caption}</caption>}
        <colgroup>{selectable && <col style={{ width: 44 }} />}{activeColumns.map(column => <col key={column.id} style={columnStyle(column)} />)}</colgroup>
        <thead><tr>{selectable && <th scope="col" data-register-pin="selection" style={{ position: "sticky", left: 0, zIndex: 4 }}><Checkbox aria-label="Select all visible rows" checked={allSelected ? true : selectedIds.length ? "indeterminate" : false} onCheckedChange={toggleAll} /></th>}{activeColumns.map(column => <th key={column.id} data-register-column={column.id} data-register-align={alignment(column)} {...column.headerProps} scope="col" aria-label={column.label || undefined} data-value-type={column.valueType === "number" || column.valueType === "currency" ? "numeric" : "text"} data-register-pin={!column.label ? "selection" : column.id === identity?.id ? "identity" : column.fixed === "right" ? "actions" : undefined} style={{ ...column.headerProps?.style, ...pin(column, true), textAlign: alignment(column) }}><div className="flex items-center gap-1" style={{ justifyContent: alignment(column) === "right" ? "flex-end" : alignment(column) === "center" ? "center" : "flex-start" }}>{column.fixed === "right" ? <span className="register-actions-heading">Actions</span> : column.header ?? column.label}</div>{column.label && column.fixed !== "right" && <div role="separator" aria-orientation="vertical" aria-label={`Resize ${column.label}`} aria-valuenow={width(column)} tabIndex={0} title="Drag to resize column width" onPointerDown={event => startResize(event, column.id, event.currentTarget.parentElement?.getBoundingClientRect().width ?? width(column))} onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); setWidths(previous => ({ ...previous, [column.id]: Math.max(105, Math.min(440, width(column) + (event.key === "ArrowRight" ? 10 : -10))) })); } }} className="register-column-resizer" />}</th>)}</tr></thead>
        <tbody>{visible.map(record => { const id = recordId(record); return <BulkRowContext.Provider key={id} value={{ id, name: recordLabel?.(record) ?? id }}><tr {...rowProps?.(record)} data-row-handled={rowProps?.(record)?.onClick ? "true" : undefined} data-slot="table-row" data-row-selected={selectable ? selectedIds.includes(id) : rowProps?.(record)?.["data-row-selected" as keyof React.ComponentProps<"tr">] as boolean | undefined}>{selectable && <td data-register-pin="selection" style={{ position: "sticky", left: 0, zIndex: 2 }} onClick={event => event.stopPropagation()}><Checkbox aria-label={`Select ${recordLabel?.(record) ?? id}`} checked={selectedIds.includes(id)} onCheckedChange={() => setSelected(previous => previous.includes(id) ? previous.filter(key => key !== id) : [...previous, id])} /></td>}{activeColumns.map(column => { const props = column.cellProps?.(record); return <td key={column.id} data-register-column={column.id} data-register-align={alignment(column)} {...props} data-slot="table-cell" data-value-type={column.valueType === "number" || column.valueType === "currency" ? "numeric" : "text"} data-register-pin={!column.label ? "selection" : column.id === identity?.id ? "identity" : column.fixed === "right" ? "actions" : undefined} style={{ ...props?.style, ...pin(column), textAlign: alignment(column) }}><div data-slot="table-cell-content">{column.fixed === "right" ? <RegisterActionsCell>{column.cell(record)}</RegisterActionsCell> : column.cell(record)}</div></td>; })}</tr></BulkRowContext.Provider>; })}</tbody>
      </table>
    </div>}
    {paging && pagination && <ListPaginationFooter page={paging.page} perPage={paging.pageSize} total={paging.totalCount} onPageChange={pagination.onPageChange} onPerPageChange={pagination.onPageSizeChange} pending={loading} />}
    {footer}
    {!pagination && !hasExternalFooter && <div data-register-summary-footer><ListPaginationFooter page={1} perPage={Math.max(1, visible.length)} total={visible.length} onPageChange={() => {}} fixedPageSize /></div>}
  </div></BulkRegistryContext.Provider>;
}

"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { collectionLabel } from "@/lib/collection-label";
import { cn } from "@/lib/utils";
import { registerPage } from "./register-model";
import { useRegisterCount } from "./register-page-surface";

export function ListPaginationFooter({ page, perPage, total, onPageChange, onPerPageChange, perPageOptions = [5, 10, 15, 25, 50], itemName = "items", itemNameSingular, pending = false, visibleMatches, fixedPageSize = false }: {
  page: number; perPage: number; total: number; onPageChange: (page: number) => void; onPerPageChange?: (perPage: number) => void;
  perPageOptions?: number[]; itemName?: string; itemNameSingular?: string; pending?: boolean; visibleMatches?: number; fixedPageSize?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const normalized = registerPage(page, perPage, total);
  useRegisterCount(normalized.totalCount, 2, root);
  const current = normalized.page;
  const from = normalized.totalCount === 0 ? 0 : (current - 1) * normalized.pageSize + 1;
  const to = Math.min(normalized.totalCount, current * normalized.pageSize);
  const sizes = [...new Set([...perPageOptions, normalized.pageSize])].sort((a, b) => a - b);
  useEffect(() => { if (!pending && current !== page) onPageChange(current); }, [pending, current, page, onPageChange]);
  return <div ref={root} className={cn("register-pagination", pending && "opacity-60")} aria-label="Pagination">
    <div className="register-pagination-summary">
      {(onPerPageChange || fixedPageSize) && <label><span>Rows per page</span><select aria-label="Rows per page" disabled={fixedPageSize} value={normalized.pageSize} onChange={event => { onPerPageChange?.(Number(event.target.value)); onPageChange(1); }}>{sizes.map(size => <option key={size} value={size}>{size}</option>)}</select></label>}
      {visibleMatches !== undefined ? <span><strong>{visibleMatches}</strong> {visibleMatches === 1 ? "match" : "matches"} on this page · {total.toLocaleString()} {collectionLabel(total, itemName, itemNameSingular)} across all pages</span> : <span className="register-range">Showing {from}–{to} of {normalized.totalCount.toLocaleString()}</span>}
    </div>
    <div className="register-pagination-buttons">
      <button type="button" aria-label="First page" disabled={pending || current <= 1} onClick={() => onPageChange(1)}><ChevronsLeft /></button>
      <button type="button" disabled={pending || current <= 1} onClick={() => onPageChange(current - 1)}><ChevronLeft /><span>Prev</span></button>
      <span className="register-page-number">Page {current} of {normalized.pages}</span>
      <button type="button" disabled={pending || current >= normalized.pages} onClick={() => onPageChange(current + 1)}><span>Next</span><ChevronRight /></button>
      <button type="button" aria-label="Last page" disabled={pending || current >= normalized.pages} onClick={() => onPageChange(normalized.pages)}><ChevronsRight /></button>
    </div>
  </div>;
}

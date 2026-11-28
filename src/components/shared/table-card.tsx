"use client";

import { TablePagination } from "@/components/shared/table-pagination";
import { cn } from "@/lib/utils";
import * as React from "react";

interface TableCardProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  toolbar?: React.ReactNode;
  exportAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  embedded?: boolean;
  itemName?: string;
  page?: number;
  perPage?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
}

/** Shared section surface and pagination for native record tables. */
export function TableCard({
  title,
  description,
  action,
  toolbar,
  exportAction,
  children,
  className,
  embedded = false,
  itemName = "rows",
  page,
  perPage,
  total,
  onPageChange,
  onPerPageChange,
}: TableCardProps) {
  const paginated = typeof page === "number" && typeof onPageChange === "function";

  return (
    <section data-register-card data-register-section-card data-embedded={embedded || undefined} className={cn("min-w-0", embedded ? "space-y-2" : "space-y-4", className)}>
      {(title || description || action || exportAction) && <div data-register-section-header className="flex flex-wrap items-end justify-between gap-3"><div className="min-w-0 space-y-1">{title && <h2 className="font-display text-lg font-semibold leading-tight">{title}{typeof total === "number" ? <span data-register-count>{total.toLocaleString()} {total === 1 ? "record" : "records"}</span> : <span data-register-section-count />}</h2>}{description && <p className="text-sm text-ink-soft">{description}</p>}</div><div className="flex flex-wrap items-center gap-2"><div data-register-local-header-tools />{exportAction}{action}</div></div>}
      {toolbar}
      <div data-table-card className={cn("paper-card overflow-hidden", embedded ? "rounded-lg" : "rounded-2xl")}>
        <div data-table-body className="min-w-0">
          {children}
        </div>
        {paginated && (
          <TablePagination
            page={page}
            perPage={perPage ?? 15}
            total={total ?? 0}
            itemName={itemName}
            onPageChange={onPageChange}
            onPerPageChange={onPerPageChange}
          />
        )}
      </div>
    </section>
  );
}

/** Preferred surface name; TableCard remains the existing page API. */
export const RegisterCard = TableCard;

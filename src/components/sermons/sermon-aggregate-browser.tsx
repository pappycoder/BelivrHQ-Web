"use client";
import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { useListFilterState } from "@/hooks/use-list-filter-state";


import { ListToolbar } from "@/components/shared/list-toolbar";

import { StaggerGroup,StaggerItem } from "@/components/paper/motion/primitives";
import {
EmptyState,
ListPaginationFooter,
ManageHeading,
RowActions,
SearchField,
SortDirectionToggle,
ViewToggle,
} from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard } from "@/components/paper/stat";
import { ExportDropdown } from "@/components/shared/export-dropdown";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { Button } from "@/components/ui/button";
import {
Select,
SelectContent,
SelectItem,
SelectTrigger,
SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/hooks/use-media";
import type { AggregatedItem } from "@/hooks/use-sermons";
import {
ArrowUpDown as ArrowUpDownIcon,
LayoutGrid,
Rows3,
Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

const PAGE_SIZE = 15;

type SortValue = "count" | "name" | "lastDate";

/**
 * Shared browser for the sermon series and speakers aggregates: server payload
 * is complete, so search, sort, paging and export run client-side, and the
 * card design stays per-content (the host passes its own card renderer).
 */
export function SermonAggregateBrowser({
  eyebrow,
  title,
  description,
  nounSingular,
  nounPlural,
  rows,
  isLoading,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  filterParam,
  nameColumnLabel,
  lastColumnLabel,
  renderCard,
}: {
  eyebrow: string;
  title: string;
  description: string;
  nounSingular: string;
  nounPlural: string;
  rows: AggregatedItem[];
  isLoading: boolean;
  emptyIcon: React.ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  /** Query param the sermons archive understands (`series` or `speaker`). */
  filterParam: "series" | "speaker";
  nameColumnLabel: string;
  lastColumnLabel: string;
  renderCard: (item: AggregatedItem, open: () => void) => React.ReactNode;
}) {
  const router = useRouter();
  const [query, setQuery] = useListFilterState("sermons:query", "");
  const [sortBy, setSortBy] = useListFilterState<SortValue>("sermons:sortBy", "count");
  const [sortOrder, setSortOrder] = useListFilterState<"asc" | "desc">("sermons:sortOrder", "desc");
  const [page, setPage] = useListFilterState("sermons:page", 1);
  const [perPage, setPerPage] = useListFilterState("sermons:perPage", PAGE_SIZE);
  const [view, setView] = useListFilterState<"table" | "cards">("sermons:view", "table");

  const open = (item: AggregatedItem) =>
    router.push(`/library/sermons?${filterParam}=${encodeURIComponent(item.name)}`);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter((item) => item.name.toLowerCase().includes(q)) : rows;
    const direction = sortOrder === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name) * direction;
      if (sortBy === "lastDate") return a.lastDate.localeCompare(b.lastDate) * direction;
      return (a.count - b.count) * direction;
    });
  }, [rows, query, sortBy, sortOrder]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, pages);
  const rowsPage = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const exportColumns = [
    { key: "name", label: nameColumnLabel },
    { key: "count", label: "Sermons counted" },
    { key: "lastDate", label: lastColumnLabel },
  ];
  const exportData = filtered.map((item) => ({
    name: item.name,
    count: item.count,
    lastDate: item.lastDate ? formatDate(item.lastDate) : "Not available",
  }));

  const manageActions = (item: AggregatedItem) => [
    {
      label: `Open ${nounSingular.toLowerCase()}'s ${nounPlural.toLowerCase()}`,
      icon: <Search />,
      onSelect: () => open(item),
    },
  ];

  const pagination = (
    <div className="paper-card rounded-2xl">
      <ListPaginationFooter
        page={safePage}
        perPage={perPage}
        total={total}
        onPageChange={setPage}
        onPerPageChange={(value) => { setPerPage(value); setPage(1); }}
        itemName={nounPlural.toLowerCase()}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          total ? (
            <ExportDropdown
              columns={exportColumns}
              data={exportData}
              title={title}
              filename={filterParam}
              disabled={!total}
            />
          ) : null
        }
      />

      <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label={nounPlural} value={rows.length} tone="brand" />
        <StatCard label="Sermons counted" value={rows.reduce((sum, s) => sum + s.count, 0)} tone="moss" />
        <StatCard label="Most active" value={rows.reduce((max, s) => Math.max(max, s.count), 0)} tone="sky" deltaLabel={`${nounSingular.toLowerCase()} with the most`} />
      </CompactListSummary>

      <ListToolbar
 search={<SearchField
          value={query}
          onChange={(value) => { setQuery(value); setPage(1); }}
          placeholder={`Search ${nounPlural.toLowerCase()}…`}
          className="w-full max-w-xs"
        />}
 controls={<>
<SortDirectionToggle
            ascending={sortOrder === "asc"}
            onToggle={() => { setSortOrder((o) => (o === "asc" ? "desc" : "asc")); setPage(1); }}
          />
<ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table", icon: <Rows3 /> },
              { value: "cards", label: "Cards", icon: <LayoutGrid /> },
            ]}
          />
</>}
>
<Select value={sortBy} onValueChange={(value) => { setSortBy(value as SortValue); setPage(1); }}>
            <SelectTrigger aria-label={`Sort ${nounPlural.toLowerCase()}`} className="h-9 w-44 rounded-full border-line bg-card text-sm shadow-none">
              <ArrowUpDownIcon /> <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="count">Most sermons</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="lastDate">Recently active</SelectItem>
            </SelectContent>
          </Select>
</ListToolbar>

      {isLoading ? (
        <div className={view === "cards" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2"}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={view === "cards" ? "h-32 rounded-2xl" : "h-14 rounded-xl"} />
          ))}
        </div>
      ) : rowsPage.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={query ? `No ${nounPlural.toLowerCase()} match that` : emptyTitle}
          description={query ? "Try a different name, or clear the search." : emptyDescription}
          action={query ? <Button variant="outline" size="sm" className="rounded-full border-line text-sm" onClick={() => { setQuery(""); setPage(1); }}>Clear search</Button> : undefined}
        />
      ) : view === "table" ? (
        <div className="paper-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <RegisterListAdapter embedded className="min-w-[560px]" tableId="sermons-sermon-aggregate-browser-1" recordType="aggregate" records={rowsPage ?? []} recordKey="name">
              <div className="rule-label grid grid-cols-[minmax(0,2.2fr)_0.8fr_1.2fr_auto] items-center gap-3 border-b border-line px-5 py-2.5">
                <span>{nameColumnLabel}</span>
                <span className="text-right">Sermons</span>
                <span>{lastColumnLabel}</span>
                <ManageHeading />
              </div>
              <div className="divide-y divide-line/70">
                {rowsPage.map((item) => (
                  <div
                    key={item.name}
                    className="group grid grid-cols-[minmax(0,2.2fr)_0.8fr_1.2fr_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    <button type="button" onClick={() => open(item)} className="min-w-0 text-left">
                      <span className="block truncate text-sm font-semibold hover:text-brand">{item.name}</span>
                    </button>
                    <span className="num text-right text-sm tabular-nums">{item.count}</span>
                    <span className="num text-sm text-ink-faint">{item.lastDate ? formatDate(item.lastDate) : "Not available"}</span>
                    <div className="flex justify-end">
                      <RowActions actions={manageActions(item)} />
                    </div>
                  </div>
                ))}
              </div>
            </RegisterListAdapter>
          </div>
          <div className="border-t border-line px-5 py-3">
            <ListPaginationFooter
              page={safePage}
              perPage={perPage}
              total={total}
              onPageChange={setPage}
              onPerPageChange={(value) => { setPerPage(value); setPage(1); }}
              itemName={nounPlural.toLowerCase()}
            />
          </div>
        </div>
      ) : (
        <>
          <StaggerGroup className="navigation-tour-records grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rowsPage.map((item) => (
              <StaggerItem key={item.name}>{renderCard(item, () => open(item))}</StaggerItem>
            ))}
          </StaggerGroup>
          {pagination}
        </>
      )}
    </div>
  );
}

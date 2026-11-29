"use client";
import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { SearchNoResults } from "@/components/shared/search-no-results";
import { UnifiedRegisterTable } from "@/components/shared/unified-register-table";
import { useListFilterState } from "@/hooks/use-list-filter-state";
import { useListSearch } from "@/hooks/use-list-search";

import { ListToolbar } from "@/components/shared/list-toolbar";

import { PageQueryError } from "@/components/shared/page-query-error";

import { useManageConfirmation } from "@/components/shared/manage-confirmation";

import { CategoryFormDialog } from "@/components/assets/category-form-dialog";
import { EmptyState,FilterChip } from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard,Tag } from "@/components/paper/stat";
import { ConfirmDeleteDialog } from "@/components/pastoral/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import {
DropdownMenu,
DropdownMenuContent,
DropdownMenuItem,
DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ActionTooltip } from "@/components/ui/tooltip";
import {
useArchiveAssetCategory,
useAssetCategories,
useDeleteAssetCategory,
useRestoreAssetCategory,
type AssetCategory,
} from "@/hooks/use-assets";
import { formatDate } from "@/hooks/use-media";
import { usePermissions } from "@/hooks/use-permissions";
import { getToastErrorMessage,toast } from "@/lib/toast";
import { MoreHorizontal,PencilLine,Plus } from "lucide-react";
import Link from "next/link";
import * as React from "react";

export default function AssetCategoriesPage() {
  const { confirm, dialog } = useManageConfirmation();
  const { can, ready } = usePermissions();
  const canCreate = ready && can("assets:categories", "create");
  const canUpdate = ready && can("assets:categories", "update");
  const canDelete = ready && can("assets:categories", "delete");

  const [archivedView, setArchivedView] = useListFilterState("archivedView", false);
  const [formTarget, setFormTarget] = React.useState<{ open: boolean; category: AssetCategory | null }>({ open: false, category: null });
  const [deleteTarget, setDeleteTarget] = React.useState<AssetCategory | null>(null);

  const categories = useAssetCategories(archivedView ? true : undefined);
  const archive = useArchiveAssetCategory();
  const restore = useRestoreAssetCategory();
  const del = useDeleteAssetCategory();

  const { rows, query: listQuery, clearSearch, search: listSearch } = useListSearch(categories.data ?? [], "query", "Search asset categories…");

  if (categories.isError) return <PageQueryError title="Asset categories" />;

  return (
    <div className="space-y-6">
      {dialog}
      <PageHeader
        eyebrow={
          <Link href="/operations/assets" className="flex items-center gap-1.5 hover:text-ink">← Operations · Assets</Link>
        }
        title="Organise your asset register with categories."
        description="Sound, transport and furniture: group assets the way the team already thinks about them."
        actions={
          canCreate ? (
            <Button className="h-9 gap-1.5 rounded-full text-sm" onClick={() => setFormTarget({ open: true, category: null })}>
              <Plus className="size-3.5" /> New category
            </Button>
          ) : null
        }
      />

      <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Categories" value={rows.length} tone="brand" deltaLabel={archivedView ? "archived" : "in rotation"} />
        <StatCard label="In use" value={rows.filter((c) => !c.archivedAt).length} tone="moss" />
        <StatCard label="Recently added" value={rows.filter((c) => c.createdAt >= new Date(Date.now() - 30 * 86_400_000).toISOString()).length} tone="sky" deltaLabel="last 30 days" />
      </CompactListSummary>

      <ListToolbar search={listSearch}>
        <FilterChip active={!archivedView} onClick={() => setArchivedView(false)}>Active</FilterChip>
        <FilterChip active={archivedView} onClick={() => setArchivedView(true)}>Archived</FilterChip>
      </ListToolbar>

      {categories.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : rows.length === 0 ? (
        (listQuery.trim() ? <SearchNoResults onClear={clearSearch} /> : <EmptyState
          icon={<Plus />}
          title={archivedView ? "No archived categories" : "No categories yet"}
          description="Categories keep the register readable. Make the first one now."
          action={canCreate ? <Button size="sm" variant="outline" className="rounded-full border-line text-sm" onClick={() => setFormTarget({ open: true, category: null })}>Add a category</Button> : undefined}
        />)
      ) : (
        <UnifiedRegisterTable extraFields tableId={"asset-categories"} label="Asset categories" mode="server" embedded records={rows} recordId={(category) => String(category.id)} columns={[{ id: "category", label: "Category", fixed: "left", cell: (category) => {
return (<div className="flex min-w-0 items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand font-display text-sm font-semibold">
                  {category.name.slice(0, 1).toUpperCase()}
                </span>
<span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{category.name}</span>
                  <span className="block truncate text-xs text-ink-faint">{category.description || `Created ${formatDate(category.createdAt)}`}</span>
                </span></div>); } },
{ id: "status", label: "Status", cell: (category) => {
return (<div className="flex min-w-0 items-center gap-2">{category.archivedAt ? <Tag tone="neutral">Archived</Tag> : null}</div>); } },
{ id: "actions", label: "Actions", fixed: "right", cell: (category) => {
return (<div className="flex min-w-0 items-center gap-2"><div className="flex shrink-0 items-center gap-1">
                  {canUpdate && !category.archivedAt ? (
                    <ActionTooltip label={`Edit ${category.name}`}>
                      <button type="button" onClick={() => setFormTarget({ open: true, category })} className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-muted hover:text-ink">
                        <PencilLine className="size-3.5" />
                      </button>
                    </ActionTooltip>
                  ) : null}
                  {canDelete ? (
                    <DropdownMenu>
                      <ActionTooltip label={`Manage ${category.name}`}>
                        <DropdownMenuTrigger asChild>
                          <button type="button" aria-label={`Manage ${category.name}`} className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-muted hover:text-ink">
                            <MoreHorizontal className="size-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                      </ActionTooltip>
                      <DropdownMenuContent align="end" className="w-40">
                        {category.archivedAt ? (
                          <DropdownMenuItem className="text-sm" onClick={() => confirm({ title: "Restore category?", subject: category.name, onConfirm: () => restore.mutateAsync(category.id, { onSuccess: () => toast("Category restored."), onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't restore it.")) }) })}>
                            Restore
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem className="text-sm" onClick={() => confirm({ title: "Archive category?", subject: category.name, onConfirm: () => archive.mutateAsync(category.id, { onSuccess: () => toast("Category archived."), onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't archive it.")) }) })}>
                            Archive
                          </DropdownMenuItem>
                        )}
                        {!category.archivedAt ? (
                          <DropdownMenuItem className="text-sm text-rose" onClick={() => setDeleteTarget(category)}>Delete</DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </div></div>); } }]} />
      )}

      <CategoryFormDialog
        open={formTarget.open}
        onOpenChange={(value) => setFormTarget({ open: value, category: value ? formTarget.category : null })}
        category={formTarget.category}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(value) => !value && setDeleteTarget(null)}
        title="Delete this category?"
        description={deleteTarget ? `${deleteTarget.name} will be removed. Assets already filed under it keep their tag.` : ""}
        confirmLabel="Delete"
        pending={del.isPending}
        pendingLabel="Deleting…"
        onConfirm={() => {
          if (!deleteTarget) return;
          del.mutate(deleteTarget.id, {
            onSuccess: () => { toast("Category deleted."); setDeleteTarget(null); },
            onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't delete it.")),
          });
        }}
      />
    </div>
  );
}

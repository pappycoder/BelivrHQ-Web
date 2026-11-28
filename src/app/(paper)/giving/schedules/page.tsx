"use client";
import { SearchNoResults } from "@/components/shared/search-no-results";
import { useListSearch } from "@/hooks/use-list-search";

import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { useListFilterState } from "@/hooks/use-list-filter-state";


import { monthlyGivingEstimate } from "@/lib/recurring-giving";

import { PageQueryError } from "@/components/shared/page-query-error";

import { ListToolbar } from "@/components/shared/list-toolbar";

import { RecurringGivingDialog } from "@/components/giving/recurring-giving-dialog";
import { StaggerGroup,StaggerItem } from "@/components/paper/motion/primitives";
import { EmptyState,FilterChip,ListPaginationFooter,ManageHeading,PersonAvatar,RowActions } from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard,Tag } from "@/components/paper/stat";
import { ConfirmDeleteDialog } from "@/components/pastoral/confirm-delete-dialog";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNaira } from "@/hooks/use-analytics";
import {
useCancelRecurringGiving,
usePauseRecurringGiving,
useRecurringGiving,
useResumeRecurringGiving,
type RecurringGiving,
} from "@/hooks/use-giving";
import { formatDate } from "@/hooks/use-media";
import { usePermissions } from "@/hooks/use-permissions";
import { getToastErrorMessage,toast } from "@/lib/toast";
import { Ban,CalendarClock,Pause,PlayCircle,Repeat,ShieldOff } from "lucide-react";
import * as React from "react";


const PAGE_SIZE = 15;

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
};

export default function GivingSchedulesPage() {
  const { can, ready } = usePermissions();
  const canManage = ready && can("giving", "update");
  const canCreate = ready && can("giving", "create");

  const [page, setPage] = useListFilterState("page", 1);
  const [perPage, setPerPage] = useListFilterState("perPage", PAGE_SIZE);
  const [activeFilter, setActiveFilter] = useListFilterState<"" | "true" | "false">("activeFilter", "");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [cancelTarget, setCancelTarget] = React.useState<RecurringGiving | null>(null);

  const recurring = useRecurringGiving({
    page,
    limit: perPage,
    isActive: activeFilter === "" ? undefined : activeFilter === "true",
  });
  const pause = usePauseRecurringGiving();
  const resume = useResumeRecurringGiving();
  const cancel = useCancelRecurringGiving();

  const { rows, query: listQuery, clearSearch, search: listSearch } = useListSearch(recurring.data?.data ?? [], "query", "Search schedules on this page…");
  const total = recurring.data?.meta?.total ?? 0;
  const activeMonthly = monthlyGivingEstimate(rows);

  const act = (mutation: typeof pause, id: string, message: string) =>
    mutation.mutateAsync(id, {
      onSuccess: () => toast(message),
      onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't reach the schedule.")),
    });

  if (recurring.isError) return <PageQueryError title="Recurring giving" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Giving · Recurring"
        title="The floor under the year."
        description="Manage scheduled gifts, pause them when needed and follow up on failed payments."
        actions={
          canCreate ? (
            <Button className="h-9 gap-1.5 rounded-full text-sm" onClick={() => setDialogOpen(true)}>
              <Repeat className="size-3.5" /> New schedule
            </Button>
          ) : null
        }
      />

      <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {recurring.isPending ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />) : <>
        <StatCard label="Schedules" value={total} tone="brand" icon={<CalendarClock className="size-4" />} deltaLabel="in the book" />
        <StatCard label="Projected / month" value={activeMonthly} prefix="₦" tone="moss" deltaLabel="monthly average · this page" />
        <StatCard label="Paused" value={rows.filter((r) => !r.isActive).length} tone="gold" deltaLabel="this page" />
        <StatCard label="Needing attention" value={rows.filter((r) => r.failedAttemptCount > 0).length} tone="rose" icon={<ShieldOff className="size-4" />} deltaLabel="failed attempts" />
        </>}
      </CompactListSummary>

      <ListToolbar search={listSearch}>
<FilterChip active={activeFilter === ""} onClick={() => { setActiveFilter(""); setPage(1); }}>All</FilterChip>
<FilterChip active={activeFilter === "true"} onClick={() => { setActiveFilter("true"); setPage(1); }}>Active</FilterChip>
<FilterChip active={activeFilter === "false"} onClick={() => { setActiveFilter("false"); setPage(1); }}>Paused & ended</FilterChip>
<span className="ml-auto text-xs text-ink-faint">New recurring gifts are set up online by the giver.</span>
</ListToolbar>

      {recurring.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : rows.length === 0 ? (
        (listQuery.trim() ? <SearchNoResults onClear={clearSearch} /> : <EmptyState
          icon={<Repeat />}
          title={activeFilter ? "Nothing in this state" : "No standing gifts yet"}
          description="Recurring gifts help your church plan ahead."
        />)
      ) : (
        <RegisterListAdapter className="paper-card min-w-[1040px] divide-y divide-line/70 overflow-hidden rounded-2xl" tableId="giving-schedules-1" records={rows ?? []} recordKey="id"><StaggerGroup className="divide-y divide-line/70">
          <div className="rule-label grid grid-cols-[minmax(0,1.6fr)_1fr_0.9fr_1fr_1fr_auto] items-center gap-3 border-b border-line px-5 py-2.5">
            <span>Giver</span>
            <span>Fund</span>
            <span className="text-right">Amount</span>
            <span>Frequency</span>
            <span>Next charge</span>
            <ManageHeading />
          </div>
          {rows.map((schedule) => (
            <StaggerItem key={schedule.id}>
              <div className="group flex flex-wrap items-center gap-3 px-5 py-3 sm:grid sm:grid-cols-[minmax(0,1.6fr)_1fr_0.9fr_1fr_1fr_auto] sm:gap-3">
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <PersonAvatar name={schedule.memberName ?? "A giver"} size="xs" />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 basis-24 truncate text-sm font-medium">{schedule.memberName ?? `Member ${schedule.memberId.slice(0, 6)}`}</span>
                      <Tag className="shrink-0" tone={schedule.isActive ? "moss" : "neutral"} dot>{schedule.isActive ? "Active" : "Paused"}</Tag>
                      {schedule.failedAttemptCount > 0 ? <Tag className="shrink-0" tone="rose">{schedule.failedAttemptCount} failed</Tag> : null}
                    </span>
                    <span className="block truncate text-xs text-ink-faint">
                      {schedule.lastChargeDate ? `last charged ${formatDate(schedule.lastChargeDate)}` : "not yet charged"}
                    </span>
                  </span>
                </span>
                <span className="truncate text-sm text-ink-soft">{schedule.categoryName}</span>
                <span className="num text-right text-sm font-semibold">{formatNaira(schedule.amount)}</span>
                <span className="text-sm text-ink-soft">{FREQUENCY_LABELS[schedule.frequency] ?? schedule.frequency}</span>
                <span className="num text-sm text-ink-soft">{schedule.nextChargeDate ? formatDate(schedule.nextChargeDate) : "Not available"}</span>
                <RowActions
                  actions={[
                    canManage && schedule.isActive && {
                      label: "Pause schedule", confirmation: { subject: `${schedule.memberName ?? "Giver"} · ${schedule.categoryName ?? "Giving schedule"}` },
                      icon: <Pause />,
                      onSelect: () => act(pause, schedule.id, "Schedule paused."),
                      bulk: { key: "pause", label: "Pause selected schedules", run: () => pause.mutateAsync(schedule.id) },
                    },
                    canManage && !schedule.isActive && {
                      label: "Resume schedule", confirmation: { subject: `${schedule.memberName ?? "Giver"} · ${schedule.categoryName ?? "Giving schedule"}` },
                      icon: <PlayCircle />,
                      tone: "success",
                      onSelect: () => act(resume, schedule.id, "Schedule resumed."),
                      bulk: { key: "resume", label: "Resume selected schedules", run: () => resume.mutateAsync(schedule.id) },
                    },
                    canManage && schedule.isActive && {
                      label: "Cancel schedule",
                      icon: <Ban />,
                      tone: "danger",
                      onSelect: () => setCancelTarget(schedule),
                      bulk: { key: "cancel", label: "Cancel selected schedules", destructive: true, run: () => cancel.mutateAsync(schedule.id) },
                    },
                  ]}
                />
              </div>
            </StaggerItem>
          ))}
          <ListPaginationFooter visibleMatches={listQuery.trim() ? rows.length : undefined}
            page={page}
            perPage={perPage}
            total={total}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            itemName="schedules"
            pending={recurring.isFetching}
          />
        </StaggerGroup></RegisterListAdapter>
      )}

      <RecurringGivingDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      <ConfirmDeleteDialog
        open={!!cancelTarget}
        onOpenChange={(value) => !value && setCancelTarget(null)}
        title="Cancel this standing gift?"
        description={cancelTarget ? `${cancelTarget.memberName ?? "The giver"}'s ${FREQUENCY_LABELS[cancelTarget.frequency] ?? cancelTarget.frequency} gift of ${formatNaira(cancelTarget.amount)} toward ${cancelTarget.categoryName} stops here. Past charges keep their receipts.` : ""}
        confirmLabel="Cancel schedule"
        pending={cancel.isPending}
        pendingLabel="Cancelling…"
        onConfirm={() => {
          if (!cancelTarget) return;
          cancel.mutate(cancelTarget.id, {
            onSuccess: () => { toast("Schedule cancelled."); setCancelTarget(null); },
            onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't cancel it.")),
          });
        }}
      />
    </div>
  );
}

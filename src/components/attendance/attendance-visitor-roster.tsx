"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { UserPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useVisitorsList, type Visitor } from "@/hooks/use-visitors";
import { VisitorFormDialog } from "@/components/visitors/visitor-form-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useRecordBulkAttendance,
  type AttendanceCategory,
} from "@/hooks/use-attendance";
import { useBulkCheckIn } from "@/hooks/use-events";
import { confirmDiscardChanges } from "@/hooks/use-unsaved-changes";
import { SearchField } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/loading-state";
import { AttendanceRosterTable } from "./attendance-roster-table";
import { AttendanceSelectionBar } from "./attendance-selection-bar";
import { getToastErrorMessage, toast } from "@/lib/toast";

/** Uses visitor IDs throughout; creating a visitor never records attendance. */
export function AttendanceVisitorRoster({
  contextType,
  contextId,
  branchId,
  attendanceDate,
  recordedIds,
  category = "unspecified",
  busy = false,
  active = true,
  onDirtyChange,
  onBusyChange,
  onCountChange,
}: {
  contextType: "service" | "event";
  contextId: string;
  branchId?: string;
  attendanceDate: string;
  recordedIds: Set<string>;
  category?: AttendanceCategory;
  busy?: boolean;
  active?: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onCountChange?: (count: number | undefined) => void;
}) {
  const { can, ready } = usePermissions();
  const canRead = ready && can("visitors:list", "read");
  const canCreate = ready && can("visitors:new", "create");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editable, setEditable] = useState(false);
  const [selected, setSelected] = useState<Map<string, Visitor>>(new Map());
  const [saving, setSaving] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const client = useQueryClient();
  const visitors = useVisitorsList(
    {
      page,
      limit: 50,
      search: search.trim() || undefined,
      sortBy: "firstName",
      sortOrder: "asc",
    },
    { enabled: canRead && active && !!contextId },
  );
  const serviceCheckIn = useRecordBulkAttendance();
  const eventCheckIn = useBulkCheckIn(contextType === "event" ? contextId : "");
  useEffect(
    () => onDirtyChange(selected.size > 0),
    [selected.size, onDirtyChange],
  );
  useEffect(() => onBusyChange(saving), [saving, onBusyChange]);
  useEffect(() => {
    setSelected(new Map());
    setEditable(false);
    setSearch("");
    setPage(1);
    setOpen(false);
  }, [contextId, attendanceDate, branchId]);
  const rows = useMemo(
    () =>
      (visitors.data?.data ?? []).filter(
        (visitor) =>
          !visitor.archivedAt &&
          !visitor.convertedMemberId &&
          (!branchId || !visitor.branchId || visitor.branchId === branchId),
      ),
    [visitors.data, branchId],
  );
  const visibleCount = visitors.isSuccess ? rows.length : undefined;
  useEffect(() => onCountChange?.(visibleCount), [visibleCount, onCountChange]);
  async function save() {
    if (
      !editable ||
      saving ||
      busy ||
      !selected.size ||
      !contextId ||
      !attendanceDate
    )
      return;
    setSaving(true);
    let recorded = 0,
      skipped = 0;
    try {
      const people = [...selected.values()].filter(
        (visitor) => !recordedIds.has(visitor.id),
      );
      let failed = 0;
      for (let start = 0; start < people.length; start += 200) {
        const batch = people.slice(start, start + 200);
        let failedIds = new Set<string>();
        if (contextType === "event") {
          const result = await eventCheckIn.mutateAsync({
            memberIds: [],
            visitorIds: batch.map((visitor) => visitor.id),
            attendanceDate,
          });
          recorded += result.checkedIn;
          skipped += result.skipped;
        } else {
          const result = await serviceCheckIn.mutateAsync({
            serviceId: contextId,
            records: batch.map((visitor) => ({
              visitorId: visitor.id,
              visitorName: [visitor.firstName, visitor.lastName]
                .filter(Boolean)
                .join(" "),
            })),
            attendanceDate,
            category,
            source: "walk_in",
          });
          recorded += result.recorded;
          skipped += result.skipped;
          failedIds = new Set(
            (result.errors ?? [])
              .map((error) => batch[error.index]?.id)
              .filter((id): id is string => !!id),
          );
          failed += failedIds.size;
        }
        const completed = new Set(
          batch
            .filter((visitor) => !failedIds.has(visitor.id))
            .map((visitor) => visitor.id),
        );
        setSelected(
          (previous) =>
            new Map([...previous].filter(([id]) => !completed.has(id))),
        );
      }
      // Named arrival queries use distinct keys on the event and service desks.
      await client.invalidateQueries({
        queryKey: ["events-attendance", contextId],
      });
      if (failed)
        toast.error(
          `${recorded} checked in. ${failed} remain selected for review and retry.`,
        );
      else {
        setEditable(false);
        setSelected(new Map());
        toast.success(
          `${recorded} checked in${skipped ? `, ${skipped} already recorded` : ""}.`,
        );
      }
    } catch (error) {
      toast.error("Visitor check-in could not be completed", {
        description: `${recorded} saved. Remaining visitors stay selected. ${getToastErrorMessage(error, "Please retry.")}`,
      });
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="attendance-visitor-roster space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-1 sm:px-5">
        <SearchField
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search existing visitors…"
          className="w-full sm:max-w-xs"
        />
        {canCreate && (
          <Button
            ref={addButton}
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || saving || !contextId}
            onClick={() => setOpen(true)}
          >
            <UserPlus className="size-4" />
            Add new visitor
          </Button>
        )}
        <p className="w-full text-xs text-ink-faint">
          Choose an existing visitor. Use the visitor form only for someone new.
          Saving their details does not check them in.
        </p>
      </div>
      {!canRead ? (
        <p className="px-5 py-6 text-sm text-ink-muted">
          Your role does not have access to the visitor list.
        </p>
      ) : visitors.isError ? (
        <div role="alert" className="p-5 text-sm">
          Visitors could not be loaded.{" "}
          <Button variant="outline" onClick={() => visitors.refetch()}>
            Retry visitors
          </Button>
        </div>
      ) : visitors.isPending ? (
        <LoadingState label="Loading visitors" variant="table" rows={3} />
      ) : (
        <>
          <AttendanceRosterTable
            compact
            rows={rows.map((visitor) => ({
              id: visitor.id,
              name: [visitor.firstName, visitor.lastName]
                .filter(Boolean)
                .join(" "),
              detail: visitor.phone ?? visitor.email ?? "Visitor",
              recorded: recordedIds.has(visitor.id),
            }))}
            selected={new Set(selected.keys())}
            editable={editable}
            busy={busy || saving}
            onEdit={() => setEditable(true)}
            onCancel={async () => {
              if (selected.size && !(await confirmDiscardChanges(true))) return;
              setSelected(new Map());
              setEditable(false);
            }}
            onToggle={(id) =>
              setSelected((previous) => {
                const next = new Map(previous);
                const visitor = rows.find((person) => person.id === id);
                if (next.has(id)) next.delete(id);
                else if (visitor) next.set(id, visitor);
                return next;
              })
            }
            onSelectAll={(ids, checked) =>
              setSelected((previous) => {
                const next = new Map(previous);
                ids.forEach((id) => {
                  const visitor = rows.find((person) => person.id === id);
                  if (checked && visitor) next.set(id, visitor);
                  else next.delete(id);
                });
                return next;
              })
            }
          />
          {!rows.length && (
            <p className="px-5 py-4 text-sm text-ink-muted">
              No available visitors on this page match the selected gathering.
              Search by name or load another page.
            </p>
          )}
          {(visitors.data?.meta?.totalPages ?? 1) > 1 && (
            <nav
              aria-label="Visitor pages"
              className="flex flex-wrap items-center justify-between gap-3 px-5"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1 || busy || saving}
                onClick={() => setPage((previous) => previous - 1)}
              >
                Previous visitors
              </Button>
              <span className="text-xs text-ink-muted">
                Page {page} of {visitors.data?.meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >= (visitors.data?.meta.totalPages ?? 1) ||
                  busy ||
                  saving
                }
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next visitors
              </Button>
            </nav>
          )}
        </>
      )}
      {canRead && (
        <AttendanceSelectionBar
          editable={editable}
          count={selected.size}
          busy={busy || saving}
          disabled={!contextId}
          onSave={save}
          onClear={() => setSelected(new Map())}
        />
      )}
      {open && canCreate && (
        <VisitorFormDialog
          open={open}
          onOpenChange={setOpen}
          initialBranchId={branchId}
          returnFocusRef={addButton}
          onSaved={(visitor) => {
            setSearch(visitor.firstName);
            setPage(1);
            setEditable(true);
          }}
        />
      )}
    </div>
  );
}

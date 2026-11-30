"use client";

import { UnifiedRegisterTable } from "@/components/shared/unified-register-table";
import { formatStatusLabel } from "@/lib/status-label";

import { PersonAvatar } from "@/components/paper/primitives";
import { Tag } from "@/components/paper/stat";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export interface AttendanceRosterRow {
  id: string;
  name: string;
  detail?: string;
  avatar?: string;
  recorded?: boolean;
  status?: string;
}

export function AttendanceEditToggle({
  editable,
  busy,
  onEdit,
  onCancel,
}: {
  editable: boolean;
  busy?: boolean;
  onEdit: () => void;
  onCancel: () => void;
}) {
  return (
    <Button
      type="button"
      variant={editable ? "ghost" : "outline"}
      size="sm"
      disabled={busy}
      onClick={editable ? onCancel : onEdit}
    >
      {editable ? "Cancel editing" : "Edit attendance"}
    </Button>
  );
}

/** Selection is a draft; confirmed attendance is never removed by this table. */
export function AttendanceRosterTable({
  rows,
  selected,
  onToggle,
  onSelectAll,
  editable,
  busy,
  onEdit,
  onCancel,
  compact = false,
}: {
  compact?: boolean;
  rows: AttendanceRosterRow[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: (ids: string[], selected: boolean) => void;
  editable: boolean;
  busy?: boolean;
  onEdit: () => void;
  onCancel: () => void;
}) {
  const available = rows.filter((row) => !row.recorded);
  const allSelected =
    available.length > 0 && available.every((row) => selected.has(row.id));
  const anySelected = available.some((row) => selected.has(row.id));
  const selectVisible = () =>
    onSelectAll(
      available.map((row) => row.id),
      !allSelected,
    );
  return (
    <div data-register-section-card className="min-w-0">
      <div data-register-section-header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          {!compact && <h2 className="font-display text-lg font-semibold">Attendance roster<span data-register-section-count /></h2>}
          <p className={compact ? "sr-only" : "text-sm font-semibold"}>
            {editable ? "Edit mode" : "View mode"}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {editable
              ? "Select people, then save to confirm their attendance."
              : "Selection is locked. Choose Edit attendance to make changes."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy || !available.length}
                onClick={selectVisible}
              >
                {allSelected ? "Deselect all shown" : "Select all shown"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={onCancel}
              >
                Cancel editing
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={onEdit}
            >
              Edit attendance
            </Button>
          )}
        </div>
      </div>
      <UnifiedRegisterTable
        tableId="individual-attendance-roster"
        label="Individual attendance roster"
        embedded
        mode="server"
        records={rows}
        selectable={false}
        recordId={row => row.id}
        recordLabel={row => row.name}
        columns={[
          { id: "draft-selection", label: "", hideable: false, width: 44,
            header: <Checkbox aria-label="Select all visible people" disabled={!editable || busy || !available.length} checked={allSelected ? true : anySelected ? "indeterminate" : false} onCheckedChange={selectVisible} />,
            cell: row => <Checkbox aria-label={`Select ${row.name}`} disabled={!editable || busy || row.recorded} checked={selected.has(row.id) || !!row.recorded} onCheckedChange={() => onToggle(row.id)} /> },
          { id: "person", label: "Person", fixed: "left", width: 260,
            cell: row => <div className="flex min-w-0 items-center gap-2.5"><PersonAvatar name={row.name} src={row.avatar} size="xs" /><span className="min-w-0 break-words"><span className="block font-medium">{row.name}</span>{row.detail && <span className="mt-0.5 block break-all text-xs text-ink-faint">{row.detail}</span>}</span></div> },
          { id: "status", label: "Status", align: "right", width: 120,
            cell: row => <Tag tone={row.recorded ? "moss" : selected.has(row.id) ? "sky" : "neutral"}>{row.recorded ? "Saved" : selected.has(row.id) ? "Selected" : formatStatusLabel(row.status, "Ready")}</Tag> },
        ]}
      />
    </div>
  );
}

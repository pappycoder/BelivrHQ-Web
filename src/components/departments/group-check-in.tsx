"use client";

import { useId, useState } from "react";
import { format } from "date-fns";
import { LoadingState } from "@/components/shared/loading-state";
import { AttendanceWorkspace } from "@/components/attendance/attendance-workspace";
import { AttendanceDeskDetails } from "@/components/attendance/attendance-desk-details";
import { GeneralAttendancePanel } from "@/components/attendance/general-attendance-panel";
import { MemberAttendanceRoster, type RosterMember } from "@/components/attendance/member-attendance-roster";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/shared/form-dialog";
import { FormActions } from "@/components/shared/form-actions";
import { ValidatedForm } from "@/components/ui/validated-form";
import { useCellGroupAttendance, useDepartmentAttendance, useRecordMeetingRoster, useRecordDepartmentAttendance, useRecordCellGroupAttendance, ATTENDANCE_STATUSES } from "@/hooks/use-admin";
import { confirmDiscardChanges, useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { getToastErrorMessage, toast } from "@/lib/toast";

/** The same desk for both group types; attendance history stays in its own tab. */
export function GroupCheckIn({ type, id, name, branchId, active, members, canManage, canManageHeadcount = canManage, canSeePeople = true, canSeeHeadcount, loading, error, onRetry }: {
  type: "department" | "cell_group"; id: string; name: string; branchId?: string; active: boolean;
  members: RosterMember[]; canManage: boolean; canManageHeadcount?: boolean; canSeePeople?: boolean; canSeeHeadcount: boolean;
  loading?: boolean; error?: boolean; onRetry?: () => void;
}) {
  const guestInputId = useId();
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [status, setStatus] = useState("present");
  const [notes, setNotes] = useState("");
  const [guest, setGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [rosterDirty, setRosterDirty] = useState(false);
  const [headcountDirty, setHeadcountDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const departmentRecords = useDepartmentAttendance(type === "department" && canSeePeople ? id : "", date);
  const cellRecords = useCellGroupAttendance(type === "cell_group" && canSeePeople ? id : "", date);
  const records = type === "department" ? departmentRecords : cellRecords;
  const roster = useRecordMeetingRoster(type, id);
  const departmentGuest = useRecordDepartmentAttendance(id);
  const cellGuest = useRecordCellGroupAttendance(id);
  const guestMutation = type === "department" ? departmentGuest : cellGuest;
  const saving = busy || guestMutation.isPending;
  const dirty = rosterDirty || headcountDirty || !!guestName.trim();
  useUnsavedChanges(dirty);
  const context = { type, id, name, branchId, active };
  return <div className="space-y-5 min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Label className="flex flex-wrap items-center gap-3">Meeting date
        <Input type="date" aria-label="Meeting date" className="w-auto" value={date} disabled={saving} onChange={async event => {
          const next = event.target.value;
          if (!next || (dirty && !(await confirmDiscardChanges()))) return;
          setRosterDirty(false); setHeadcountDirty(false); setGuestName(""); setNotes(""); setDate(next);
        }}/>
      </Label>
      <p className="text-sm text-ink-muted">Both attendance methods use this meeting date.</p>
    </div>
    <AttendanceWorkspace name={name} scope={type === "department" ? "Department" : "Cell group"} desk peopleCount={canSeePeople ? members.length : undefined} canSeePeople={canSeePeople} canSeeHeadcount={canSeeHeadcount} busy={saving}
      peopleDescription="Record named attendance for group members or a guest."
      sidebar={<AttendanceDeskDetails name={name} contextType={type} contextId={id} branchId={branchId} attendanceDate={date} namedCount={canSeePeople ? records.data?.length : undefined} namedError={canSeePeople && records.isError} expected={canSeePeople ? members.length : undefined} expectedLabel="Group members" canSeeHeadcount={canSeeHeadcount}>
        {!canSeePeople ? <p className="text-sm text-ink-muted">Named attendance requires group detail access.</p> : records.isError ? <Button variant="outline" onClick={() => records.refetch()}>Retry attendance</Button> : records.isLoading ? <LoadingState label="Loading meeting attendance" variant="table" rows={2}/> : !records.data?.length ? <p className="text-sm text-ink-muted">No attendance recorded for this meeting yet.</p> : <ul className="space-y-3">{records.data.slice(0,8).map(record => <li key={record.id} className="text-sm"><p className="break-words font-medium">{record.visitorName || `${record.firstName || ""} ${record.lastName || ""}`.trim() || "Attendee"}</p><p className="text-xs text-ink-muted">{ATTENDANCE_STATUSES.find(s => s.value === record.status)?.label || record.status}</p></li>)}</ul>}
      </AttendanceDeskDetails>}>
      {canSeePeople && <TabsContent value="individual" forceMount className="data-[state=inactive]:hidden">
        <MemberAttendanceRoster key={date} compact statuses={Object.fromEntries((records.data ?? []).filter(record => record.memberId).map(record => [record.memberId!, record.status]))} members={members} loading={loading} error={error} onRetry={onRetry} disabled={!canManage || !active} onBusyChange={setBusy} onDirtyChange={setRosterDirty}
          onSubmit={memberIds => roster.mutateAsync({ memberIds, meetingDate:date, status, notes:notes.trim() || undefined })}
          controls={<div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-sm text-brand">Group members</span>{canManage && active && <Button variant="outline" disabled={saving} onClick={() => setGuest(true)}>Record guest</Button>}</div>
            <fieldset disabled={saving || !canManage || !active} className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <Label className="grid gap-2">Attendance status<select aria-label="Attendance status" className="h-10 w-full rounded-md border border-line bg-background px-3 text-sm" value={status} onChange={event => setStatus(event.target.value)}>{ATTENDANCE_STATUSES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Label>
              <Label className="grid gap-2">Meeting notes (optional)<Input aria-label="Meeting notes" maxLength={1000} value={notes} placeholder="Add a note for this attendance…" onChange={event => setNotes(event.target.value)}/></Label>
            </fieldset>
          </div>}/>
      </TabsContent>}
      {canSeeHeadcount && <TabsContent value="general" forceMount className="data-[state=inactive]:hidden"><div data-attendance-headcount data-group-headcount><GeneralAttendancePanel key={date} context={context} canManage={canManageHeadcount} attendanceDate={date} entryMode="inline" showRecords={false} onDirtyChange={setHeadcountDirty} onBusyChange={setBusy}/></div></TabsContent>}
    </AttendanceWorkspace>
    <Dialog open={guest} onOpenChange={async open => { if (saving) return; if (!open && guestName.trim() && !(await confirmDiscardChanges())) return; setGuestName(""); setGuest(open); }}>
      <FormDialogContent><DialogHeader><DialogTitle>Record guest attendance</DialogTitle><DialogDescription>Add a guest’s name to {name} for {date}. Status: {ATTENDANCE_STATUSES.find(item => item.value === status)?.label}.</DialogDescription></DialogHeader>
        <ValidatedForm onSubmit={async event => { event.preventDefault(); if (!canManage || !active || !guestName.trim()) return; try { await guestMutation.mutateAsync({visitorName:guestName.trim(), meetingDate:date, status, notes:notes.trim() || undefined}); setGuestName(""); setGuest(false); toast.success("Attendance recorded"); } catch(error) { toast.error("Attendance could not be recorded",{ description:getToastErrorMessage(error,"Please try again.") }); } }}>
          <div className="grid gap-2 py-5"><Label htmlFor={guestInputId} required>Guest name</Label><Input id={guestInputId} aria-label="Guest name" required maxLength={200} disabled={saving} value={guestName} onChange={event => setGuestName(event.target.value)}/></div>
          <FormActions><Button type="button" variant="outline" disabled={saving} onClick={async () => { if (guestName.trim() && !(await confirmDiscardChanges())) return; setGuest(false); setGuestName(""); }}>Cancel</Button><Button type="submit" disabled={saving || !guestName.trim()}>{saving ? "Saving…" : "Record guest"}</Button></FormActions>
        </ValidatedForm>
      </FormDialogContent>
    </Dialog>
  </div>;
}

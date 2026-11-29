"use client";
import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { UnifiedRegisterTable } from "@/components/shared/unified-register-table";
import { useListFilterState } from "@/hooks/use-list-filter-state";

import { ListToolbar } from "@/components/shared/list-toolbar";

import { PageQueryError } from "@/components/shared/page-query-error";

import {
AppointmentDetailDialog,
} from "@/components/appointments/appointment-detail-dialog";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import {
EmptyState,
FilterChip,
PersonAvatar,
SearchField,
} from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard,Tag } from "@/components/paper/stat";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
APPOINTMENT_STATUSES,
APPOINTMENT_STATUS_LABELS,
useAppointments,
type Appointment,
} from "@/hooks/use-appointments";
import { usePermissions } from "@/hooks/use-permissions";
import {
CalendarClock,
CheckCircle2,
CircleDashed,
Clock,
Plus,
Video,
} from "lucide-react";
import * as React from "react";



function dayLabel(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return target.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function timeOf(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default function AppointmentsPage() {
  const { can, ready } = usePermissions();
  const canCreate = ready && can("appointments", "create");
  const canUpdate = ready && can("appointments", "update");

  const [status, setStatus] = useListFilterState<string>("status", "all");
  const [query, setQuery] = useListFilterState("query", "");
  const [formOpen, setFormOpen] = React.useState(false);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [target, setTarget] = React.useState<Appointment | null>(null);

  const appointments = useAppointments({
    limit: 50,
    status: status === "all" ? undefined : status,
    search: query || undefined,
  });

  const rows = React.useMemo(() => {
    const list = [...(appointments.data?.data ?? [])];
    return list.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  }, [appointments.data]);


  const summary = appointments.data?.summary ?? {};

  if (appointments.isError) return <PageQueryError title="Appointments" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Connect · Appointments"
        title="Time set aside for people."
        description="Pastoral meetings, baptism chats, and wedding planning, with room to breathe between them."
        actions={
          canCreate ? (
            <Button className="h-9 gap-1.5 rounded-full text-sm" onClick={() => { setTarget(null); setFormOpen(true); }}>
              <Plus className="size-3.5" /> Book a time
            </Button>
          ) : null
        }
      />

      <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pending" value={summary.pending ?? 0} tone="gold" icon={<CircleDashed className="size-4" />} deltaLabel="to confirm" />
        <StatCard label="Confirmed" value={summary.confirmed ?? 0} tone="moss" icon={<CheckCircle2 className="size-4" />} />
        <StatCard label="Completed · page" value={rows.filter((a) => a.status === "completed").length} tone="sky" icon={<CalendarClock className="size-4" />} />
        <StatCard label="On the books" value={appointments.data?.total ?? 0} tone="brand" icon={<Clock className="size-4" />} />
      </CompactListSummary>

      <ListToolbar filterLabel="Appointment status" search={<SearchField value={query} onChange={setQuery} placeholder="Search title or people…" className="w-full max-w-[240px]" />}>

        <FilterChip active={status === "all"} onClick={() => setStatus("all")}>Any state</FilterChip>
        {APPOINTMENT_STATUSES.map((s) => (
          <FilterChip key={s} active={status === s} onClick={() => setStatus(s)}>
            {APPOINTMENT_STATUS_LABELS[s]}
          </FilterChip>
        ))}
      </ListToolbar>

      {appointments.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<CalendarClock />}
          title="Nothing booked"
          description="A quiet book means people are being met elsewhere, or the invitations need sending."
        />
      ) : (
        <section>
              <UnifiedRegisterTable extraFields tableId="appointments" label="Appointments" mode="server" embedded records={rows} recordId={(appointment) => String(appointment.id)} columns={[{ id: "appointment", label: "Appointment", fixed: "left", cell: (appointment) => { const who = appointment.whoKind === "visitor" && appointment.visitorName
                    ? appointment.visitorName
                    : appointment.personName ?? "Someone";
return (<button type="button" onClick={() => { setTarget(appointment); setDetailOpen(true); }} className="flex min-w-0 items-center gap-2 text-left"><PersonAvatar name={who} size="sm" />
<div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold">{appointment.title}</span>
                            {appointment.whoKind === "visitor" ? <Tag tone="gold">visitor</Tag> : null}
                            {appointment.location?.toLowerCase().includes("video") || appointment.location?.toLowerCase().includes("zoom") ? (
                              <span className="flex items-center gap-1 text-xs text-sky"><Video className="size-2.5" /> remote</span>
                            ) : null}
                          </p>
                          <p className="truncate text-sm text-ink-soft">
                            {who} · with {appointment.pastorName ?? "unassigned"}
                            {appointment.location ? ` · ${appointment.location}` : ""}
                          </p>
                        </div></button>); } },
{ id: "date", label: "Date", cell: (appointment) => dayLabel(appointment.scheduledAt) },
{ id: "time", label: "Time", cell: (appointment) => {
return (<div className="flex min-w-0 items-center gap-2"><div className="w-14 shrink-0 text-right">
                          <p className="num text-sm font-semibold">{timeOf(appointment.scheduledAt)}</p>
                        </div></div>); } },
{ id: "status", label: "Status", cell: (appointment) => {
return (<div className="flex min-w-0 items-center gap-2"><AppointmentStatusBadge status={appointment.status} /></div>); } },
{ id: "actions", label: "Actions", fixed: "right", cell: (appointment) => {
return (<div className="flex min-w-0 items-center gap-2">{canUpdate && !appointment.archivedAt ? (
                          <button type="button" onClick={() => { setTarget(appointment); setDetailOpen(true); }} className="shrink-0 rounded-full px-2 py-1 text-xs text-brand hover:underline">
                            Manage
                          </button>
                        ) : null}</div>); } }]} />
        </section>
      )}

      <AppointmentFormDialog open={formOpen} onOpenChange={setFormOpen} appointment={target} />
      <AppointmentDetailDialog open={detailOpen} onOpenChange={setDetailOpen} appointment={target} />

      <p className="text-center text-xs text-ink-faint">
        Fifteen quiet minutes after each hard conversation is not inefficiency; it&apos;s how you carry the next one well.
      </p>
    </div>
  );
}

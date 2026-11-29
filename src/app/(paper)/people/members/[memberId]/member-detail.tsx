"use client";
import { FormActions } from "@/components/shared/form-actions";
import { RecordTabsList,RecordTabsTrigger } from "@/components/shared/record-tabs";
import { UnifiedRegisterTable } from "@/components/shared/unified-register-table";
import { formatMoney } from "@/lib/money";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { formatStatusLabel } from "@/lib/status-label";


import { formatRecordDate } from "@/lib/record-date";

import { DetailHeading,DetailNavigation } from "@/components/paper/section";

import { useManageConfirmation } from "@/components/shared/manage-confirmation";

import { DeleteMemberDialog } from "@/components/members/delete-member-dialog";
import { MemberFormDialog } from "@/components/members/member-form-dialog";
import { TrendChart } from "@/components/paper/charts";
import {
DataList,
FieldRow,
PersonAvatar,
} from "@/components/paper/primitives";
import { SectionCard } from "@/components/paper/section";
import { Tag } from "@/components/paper/stat";
import { Button } from "@/components/ui/button";
import { Tabs,TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
useAddMemberNote,
useArchiveMember,
useMember,
useMemberAttendanceHistory,
useMemberGivingHistory,
useRestoreArchiveMember,
type Member,
type MemberStatus,
} from "@/hooks/use-members";
import { usePermissions } from "@/hooks/use-permissions";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { getToastErrorMessage,toast } from "@/lib/toast";
import {
Archive,
ArchiveRestore,
ArrowLeft,
CalendarCheck,
HandCoins,
Mail,
PencilLine,
Phone,
StickyNote,
UserRound
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

const STATUS_TONES: Record<MemberStatus, "moss" | "neutral" | "rose" | "sky"> = {
  active: "moss",
  inactive: "neutral",
  suspended: "rose",
  transferred: "sky",
};

export default function MemberDetail({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { confirm, dialog } = useManageConfirmation();
  const { memberId } = React.use(params);
  const { can, canAny, ready } = usePermissions();
  const member = useMember(memberId);
  const giving = useMemberGivingHistory(memberId);
  const attendance = useMemberAttendanceHistory(memberId);

  const canUpdate = ready && can("members:all", "update");
  const canDelete = ready && can("members:all", "delete");
  const canSeeGiving = ready && canAny("giving:records:read");

  const [editOpen, setEditOpen] = React.useState(false);
  const [deactivateOpen, setDeactivateOpen] = React.useState(false);
  const [noteDraft, setNoteDraft] = React.useState("");
  useUnsavedChanges(!!noteDraft.trim());

  const archive = useArchiveMember();
  const restoreArchive = useRestoreArchiveMember();
  const addNote = useAddMemberNote(memberId);

  const data: Member | undefined = member.data;

  if (member.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-40 animate-pulse rounded bg-line" />
        <div className="h-40 animate-pulse rounded-2xl bg-line" />
      </div>
    );
  }

  if (member.isError && !isMissingRecordError(member.error)) {
    return <RecordQueryError title="Member details" error={member.error} backHref="/people/members" backLabel="Back to the register" />;
  }

  if (member.isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <UserRound className="size-6 text-ink-faint" />
        <p className="text-sm font-medium">We couldn&apos;t find this person.</p>
        <p className="max-w-sm text-sm text-ink-soft">
          They may have been removed, or the link is old.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-1 rounded-full border-line text-sm">
          <Link href="/people/members">Back to the register</Link>
        </Button>
      </div>
    );
  }

  const fullName = `${data.firstName} ${data.lastName}`;
  const givingTotal = (giving.data?.data ?? []).reduce((sum, g) => sum + g.amount, 0);
  const givingCurrency = giving.data?.data?.[0]?.currency;
  const attendanceRows = attendance.data?.data ?? [];

  const giftTrend = Array.from({ length: 6 }).map((_, monthIndex) => {
    const rows = (giving.data?.data ?? []).filter((g) => {
      const d = g.givingDate ?? g.createdAt;
      const date = new Date(d);
      return date.getMonth() === monthIndex && date.getFullYear() === 2026;
    });
    return {
      label: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][monthIndex],
      total: rows.reduce((sum, row) => sum + row.amount, 0),
    };
  });

  const customEntries = Object.entries(data.customFields ?? {});

  return (
    <div className="space-y-6">
      {dialog}
      <DetailNavigation><Link
        href="/people/members"
        className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink"
      >
        <ArrowLeft className="size-3" /> People · Members
      </Link></DetailNavigation>

      <div className="paper-card rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <PersonAvatar name={fullName} src={data.photoUrl} size="xl" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <DetailHeading>
                  {fullName}
                </DetailHeading>
                <Tag tone={STATUS_TONES[data.status]} dot>{formatStatusLabel(data.status)}</Tag>
                {data.archivedAt ? <Tag tone="neutral">Archived</Tag> : null}
              </div>
              <p className="text-sm text-ink-soft">
                Member since {formatRecordDate(data.memberSince)}
                {data.city ? ` · ${data.city}` : ""}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {customEntries.slice(0, 3).map(([key, value]) => (
                  <Tag key={key} tone="gold">{key}: {String(value)}</Tag>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.email ? (
              <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 rounded-full border-line bg-card text-sm">
                <a href={`mailto:${data.email}`}>
                  <Mail className="size-3.5" /> Email
                </a>
              </Button>
            ) : null}
            {data.phone ? (
              <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 rounded-full border-line bg-card text-sm">
                <a href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}>
                  <Phone className="size-3.5" /> Call
                </a>
              </Button>
            ) : null}
            {canUpdate && !data.archivedAt ? (
              <Button size="sm" className="h-8 gap-1.5 rounded-full text-sm" onClick={() => setEditOpen(true)}>
                <PencilLine className="size-3.5" /> Edit
              </Button>
            ) : null}
            {canUpdate ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-full border-line bg-card text-sm"
                disabled={archive.isPending || restoreArchive.isPending}
                onClick={() => confirm({ title: data.archivedAt ? "Restore member?" : "Archive member?", subject: fullName, onConfirm: () => data.archivedAt
                    ? restoreArchive.mutateAsync(data.memberId, { onSuccess: () => toast(`${data.firstName} is back in the active register.`) })
                    : archive.mutateAsync(data.memberId, { onSuccess: () => toast(`${data.firstName} archived. Their records are kept.`) }) })}
              >
                {data.archivedAt ? <ArchiveRestore className="size-3.5" /> : <Archive className="size-3.5" />}
                {data.archivedAt ? "Restore" : "Archive"}
              </Button>
            ) : null}
            {canDelete && !data.archivedAt ? (
              <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-full border-line bg-card text-sm text-destructive hover:text-destructive" onClick={() => setDeactivateOpen(true)}>
                Deactivate
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="paper-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <span className="rule-label">Gifts recorded</span>
          <div>
            <p className="num font-display text-[1.9rem] font-semibold leading-none tracking-tight">
              {giving.data?.data?.length ?? 0}
            </p>
            <p className="num mt-1.5 text-sm text-ink-soft">
              {givingTotal > 0
                ? `${formatMoney(givingTotal, givingCurrency ?? "NGN")} total`
                : canSeeGiving ? "No giving yet" : "Giving is hidden for your role"}
            </p>
          </div>
        </div>
        <div className="paper-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <span className="rule-label">Check-ins on file</span>
          <div>
            <p className="num font-display text-[1.9rem] font-semibold leading-none tracking-tight">
              {attendanceRows.length}
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">
              {attendanceRows.length ? `last seen ${formatDate(attendanceRows[0]?.checkInAt ?? attendanceRows[0]?.createdAt)}` : "Attendance appears here as they gather"}
            </p>
          </div>
        </div>
        <div className="paper-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <span className="rule-label">In the family since</span>
          <div>
            <p className="font-display text-[1.6rem] font-semibold leading-none tracking-tight">
              {data.memberSince ? data.memberSince.slice(0, 4) : "Not available"}
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">added {formatDate(data.createdAt)}</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <RecordTabsList aria-label="Member details">
          <RecordTabsTrigger value="overview">
            Overview & notes
          </RecordTabsTrigger>
          {canSeeGiving ? (
            <RecordTabsTrigger value="giving">
              Giving
            </RecordTabsTrigger>
          ) : null}
          <RecordTabsTrigger value="attendance">
            Attendance
          </RecordTabsTrigger>
        </RecordTabsList>

        <TabsContent value="overview" className="mt-4 grid gap-4 lg:grid-cols-2">
          <SectionCard eyebrow="Contact" title="How to reach them">
            <DataList>
              <FieldRow label="Email">{data.email ?? "Not available"}</FieldRow>
              <FieldRow label="Phone">{data.phone ?? "Not available"}</FieldRow>
              <FieldRow label="WhatsApp">{data.whatsappNumber ?? "Not available"}</FieldRow>
              <FieldRow label="Birthday">{data.dateOfBirth ? formatDate(data.dateOfBirth) : "Not available"}</FieldRow>
            </DataList>
          </SectionCard>
          <SectionCard eyebrow="Where they are" title="Location & membership">
            <DataList>
              <FieldRow label="Address">{data.address ?? "Not available"}</FieldRow>
              <FieldRow label="City / State">{[data.city, data.state].filter(Boolean).join(", ") || "Not available"}</FieldRow>
              <FieldRow label="Status">{formatStatusLabel(data.status)}</FieldRow>
              <FieldRow label="Member since">{formatRecordDate(data.memberSince)}</FieldRow>
            </DataList>
          </SectionCard>
          {customEntries.length ? (
            <SectionCard eyebrow="Their story" title="Custom fields">
              <DataList>
                {customEntries.map(([key, value]) => (
                  <FieldRow key={key} label={key}>{String(value) || "Not available"}</FieldRow>
                ))}
              </DataList>
            </SectionCard>
          ) : null}
          <SectionCard
            eyebrow="Pastoral"
            title="Notes"
            className={customEntries.length ? "" : "lg:col-span-2"}
          >
            {data.notes ? (
              <p className="whitespace-pre-line rounded-lg border border-line bg-card p-3 text-sm leading-relaxed text-ink-soft">
                {data.notes}
              </p>
            ) : (
              <p className="flex items-center gap-2 rounded-lg border border-dashed border-line p-3 text-sm text-ink-faint">
                <StickyNote className="size-3.5" /> No notes yet. Add a note to record a conversation or care need.
              </p>
            )}
            {canUpdate ? (
              <div data-paper-form-fields className="mt-3 space-y-2">
                <Textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  placeholder="Add an admin note for this member…"
                  className="resize-none rounded-lg border-line bg-card text-sm shadow-none"
                />
                <FormActions placement="inline">
                  <Button
                    size="sm"
                    className="h-8 gap-1.5 rounded-full text-sm"
                    disabled={!noteDraft.trim() || addNote.isPending}
                    onClick={() =>
                      addNote.mutate(noteDraft.trim(), {
                        onSuccess: () => {
                          setNoteDraft("");
                          toast("Note saved.");
                        },
                        onError: (e) => toast.error(getToastErrorMessage(e, "Failed to add note")),
                      })
                    }
                  >
                    <StickyNote className="size-3" /> Save note
                  </Button>
                </FormActions>
              </div>
            ) : null}
          </SectionCard>
        </TabsContent>

        {canSeeGiving ? (
          <TabsContent value="giving" className="mt-4 space-y-4">
            {giftTrend.some((month) => month.total > 0) ? (
              <SectionCard eyebrow="Pattern" title="Giving across 2026">
                <TrendChart
                  data={giftTrend}
                  series={[{ key: "total", label: "Given", color: "var(--chart-1)" }]}
                  height={180}
                />
              </SectionCard>
            ) : null}
            <SectionCard eyebrow="Ledger" title="Every gift on record" bodyClassName="p-0">
              <UnifiedRegisterTable extraFields tableId={"member-giving-history"} label="Member giving history" loading={giving.isLoading} error={giving.isError ? "Giving history could not be loaded." : undefined} onRetry={() => void giving.refetch()} mode="server" embedded records={(giving.data?.data ?? [])} recordId={(record) => String(record.id)} columns={[{ id: "amount", label: "Amount", valueType: "currency", align: "right", fixed: "left", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><HandCoins className="size-3.5 shrink-0 text-ink-faint" />
<span className="num w-24 shrink-0 text-sm font-semibold">
                      {formatMoney(record.amount, record.currency)}
                    </span></div>); } },
{ id: "date", label: "Date", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><span className="text-sm text-ink-soft">{formatDate(record.givingDate ?? record.createdAt)}</span></div>); } },
{ id: "status", label: "Status", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><span className="ml-auto">
                      <Tag tone={record.status === "success" ? "moss" : record.status === "pending" ? "gold" : "rose"}>{formatStatusLabel(record.status)}</Tag>
                    </span></div>); } }]} />
            </SectionCard>
          </TabsContent>
        ) : null}

        <TabsContent value="attendance" className="mt-4">
          <SectionCard eyebrow="Gathering" title="Check-in history" bodyClassName="p-0">
            <UnifiedRegisterTable extraFields tableId={"member-attendance-history"} label="Member attendance history" loading={attendance.isLoading} error={attendance.isError ? "Attendance history could not be loaded." : undefined} onRetry={() => void attendance.refetch()} mode="server" embedded records={attendanceRows} recordId={(record) => String(record.id)} columns={[{ id: "gathering", label: "Gathering", fixed: "left", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><CalendarCheck className="size-3.5 shrink-0 text-ink-faint" />
<span className="min-w-0 flex-1 truncate font-medium">{record.serviceName}</span></div>); } },
{ id: "check-in", label: "Check-in", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><span className="num text-sm text-ink-soft">{formatDate(record.checkInAt)}</span></div>); } },
{ id: "source", label: "Source", cell: (record) => {
return (<div className="flex min-w-0 items-center gap-2"><Tag tone={record.source === "self" ? "sky" : "neutral"}>{record.source === "self" ? "Checked in" : record.source}</Tag></div>); } }]} />
          </SectionCard>
        </TabsContent>
      </Tabs>

      <MemberFormDialog open={editOpen} onOpenChange={setEditOpen} member={data} />
      <DeleteMemberDialog open={deactivateOpen} onOpenChange={setDeactivateOpen} members={[data]} />
    </div>
  );
}

function formatDate(value?: string) {
  return formatRecordDate(value);
}

"use client";
import { DetailHeader } from "@/components/details/detail-page";
import { UnifiedRegisterTable } from "@/components/shared/unified-register-table";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { formatRecordDate } from "@/lib/record-date";

import { DetailNavigation } from "@/components/paper/section";

import { AddFamilyMemberDialog } from "@/components/families/add-family-member-dialog";
import { DeleteFamilyDialog } from "@/components/families/delete-family-dialog";
import { FamilyFormDialog } from "@/components/families/family-form-dialog";
import { RemoveFamilyMemberDialog } from "@/components/families/remove-family-member-dialog";
import {
DataList,
EmptyState,
FieldRow,
PersonAvatar,
RowActions,
} from "@/components/paper/primitives";
import { StatCard,Tag } from "@/components/paper/stat";
import { Button } from "@/components/ui/button";
import { useFamily,type FamilyMemberInfo } from "@/hooks/use-families";
import { usePermissions } from "@/hooks/use-permissions";
import {
ArrowLeft,
Crown,
Home,
PencilLine,
UserRoundPlus,
Users,
UserX,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

function formatDate(value?: string) {
  return formatRecordDate(value);
}

export default function FamilyDetailPage({
  params,
}: {
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = React.use(params);
  const { can, ready } = usePermissions();
  const canUpdate = ready && can("families", "update");
  const canDelete = ready && can("families", "delete");

  const family = useFamily(familyId);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);
  const [removeTarget, setRemoveTarget] = React.useState<FamilyMemberInfo | null>(null);

  if (family.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-40 animate-pulse rounded bg-line" />
        <div className="h-64 animate-pulse rounded-2xl bg-line" />
      </div>
    );
  }

  if (family.isError && !isMissingRecordError(family.error)) {
    return <RecordQueryError title="Family details" error={family.error} backHref="/people/families" backLabel="Back to families" />;
  }

  if (family.isError || !family.data) {
    return (
      <EmptyState
        icon={<Home />}
        title="We couldn&apos;t find that household"
        description="The link may be old, or the family removed."
        action={
          <Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm">
            <Link href="/people/families">Back to households</Link>
          </Button>
        }
      />
    );
  }

  const f = family.data;
  const head = f.members.find((m) => m.isHead);

  return (
    <div className="space-y-4">
      <DetailNavigation><Link
        href="/people/families"
        className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink"
      >
        <ArrowLeft className="size-3" /> People · Families
      </Link></DetailNavigation>

      <DetailHeader title={f.name} avatar={<span className="grid size-12 place-items-center rounded-xl border border-line bg-brand-soft text-brand"><Home className="size-6"/></span>} badges={f.archivedAt&&<Tag tone="neutral">Archived</Tag>} subtitle={`${f.members.length} ${f.members.length===1?"person":"people"}${head?` · headed by ${head.firstName} ${head.lastName}`:" · no head assigned"}`} primary={[canUpdate&&{id:"add",label:"Add member",intent:"primary",icon:<UserRoundPlus/>,onSelect:()=>setAddOpen(true)},canUpdate&&{id:"edit",label:"Edit",icon:<PencilLine/>,onSelect:()=>setEditOpen(true)}]} overflow={[canDelete&&!f.archivedAt&&{id:"delete",label:"Delete",intent:"destructive",icon:<UserX/>,onSelect:()=>setDeleteOpen(true)}]}/>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="People together" value={f.members.length} tone="brand" icon={<Users className="size-4" />} />
        <StatCard label="Linked records" value={f.members.filter((m) => m.memberId).length} tone="moss" deltaLabel="with member profiles" />
        <div className="paper-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <span className="rule-label">Created</span>
          <span className="font-display text-xl font-semibold tracking-tight">{formatDate(f.createdAt)}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <UnifiedRegisterTable extraFields tableId={"family-member-roster"} label="Family members" mode="server" embedded records={f.members} recordId={(member) => String(member.id)} columns={[{ id: "member", label: "Member", fixed: "left", cell: (member) => {
return (<div className="flex min-w-0 items-center gap-2"><PersonAvatar name={`${member.firstName} ${member.lastName}`} size="sm" />
<div className="min-w-0 flex-1">
{member.memberId ?                     <Link
                      href={`/people/members/${member.memberId}`}
                      className="block truncate text-sm font-semibold hover:text-brand"
                    >
                      {member.firstName} {member.lastName}
                    </Link> : <span className="block truncate text-sm font-semibold">{member.firstName} {member.lastName}</span>}
                    <p className="text-xs capitalize text-ink-faint">
                      {member.relationship.replace(/[_-]/g, " ")}
                      {member.isHead ? " · head of household" : ""}
                    </p>
                  </div></div>); } },
{ id: "head-of-household", label: "Head of household", cell: (member) => {
return (<div className="flex min-w-0 items-center gap-2">{member.isHead ? (
                    <span className="flex items-center gap-1 text-xs text-gold">
                      <Crown className="size-3" /> head
                    </span>
                  ) : null}</div>); } },
{ id: "actions", label: "Actions", fixed: "right", cell: (member) => {
return (<div className="flex min-w-0 items-center gap-2"><RowActions
                    actions={[
                      canUpdate && {
                        label: `Remove ${member.firstName} ${member.lastName}`,
                        icon: <UserX />,
                        tone: "danger",
                        onSelect: () => setRemoveTarget(member),
                      },
                    ]}
                  /></div>); } }]} />

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="paper-card rounded-2xl p-4">
            <p data-tour-family-notes className="rule-label mb-2">Household notes</p>
            <DataList>
              <FieldRow label="Head">{head ? `${head.firstName} ${head.lastName}` : "Not available"}</FieldRow>
              <FieldRow label="Members">{f.members.length}</FieldRow>
              <FieldRow label="Status">{f.archivedAt ? "Archived" : "Active"}</FieldRow>
            </DataList>
          </div>
          <div className="rounded-2xl border border-dashed border-line p-4 text-sm leading-relaxed text-ink-soft">
            <p className="mb-1 font-display text-sm font-semibold text-ink">Care follows families</p>
            A visit note on one person is a visit to the household. Statements,
            greetings, and follow-up all read better with the whole home in view.
          </div>
        </aside>
      </div>

      <FamilyFormDialog open={editOpen} onOpenChange={setEditOpen} family={f} />
      <DeleteFamilyDialog open={deleteOpen} onOpenChange={setDeleteOpen} families={[f]} />
      <AddFamilyMemberDialog open={addOpen} onOpenChange={setAddOpen} family={f} />
      <RemoveFamilyMemberDialog
        open={!!removeTarget}
        onOpenChange={(value) => !value && setRemoveTarget(null)}
        familyId={f.familyId}
        familyName={f.name}
        member={removeTarget}
      />
    </div>
  );
}

"use client";
import { DetailHeader, DetailMetrics } from "@/components/details/detail-page";

import { DetailNavigation } from "@/components/paper/section";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Building2, PencilLine, Users } from "lucide-react";
import { toast } from "@/lib/toast";
import { SectionCard } from "@/components/paper/section";
import { Tag } from "@/components/paper/stat";
import { DataList, EmptyState, FieldRow, PersonAvatar } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";


import { ArchiveConfirmDialog, type ArchiveDialogKind } from "@/components/shared/archive-confirm-dialog";
import { BranchFormDialog } from "@/components/branches/branch-form-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { PageQueryError } from "@/components/shared/page-query-error";
import {
  useBranch,
  useArchiveBranch,
  useRestoreArchiveBranch,
  useDeleteBranch,
} from "@/hooks/use-branches";
import { formatDate } from "@/hooks/use-media";
import { number } from "@/lib/paper/format";

export default function BranchDetailPage({
  params,
}: {
  params: Promise<{ branchId: string }>;
}) {
  const { branchId } = React.use(params);
  const { can, ready } = usePermissions();
  const canUpdate = ready && can("branches", "update");
  const canDelete = ready && can("branches", "delete");

  const [editOpen, setEditOpen] = React.useState(false);
  const [archiveState, setArchiveState] = React.useState<ArchiveDialogKind | null>(null);

  const branchQuery = useBranch(branchId);
  const archive = useArchiveBranch();
  const restore = useRestoreArchiveBranch();
  const del = useDeleteBranch();

  const branch = branchQuery.isError ? undefined : branchQuery.data;
  const isLoading = branchQuery.isLoading;

  if (branchQuery.isError && (branchQuery.error as { statusCode?: number }).statusCode !== 404) {
    return <PageQueryError title="Branch details" />;
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (!branch) {
    return (
      <EmptyState
        icon={<Building2 />}
        title="We couldn&apos;t find this branch"
        description="It may have been deleted forever, or the link is old."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/admin/locations">Back to locations</Link></Button>}
      />
    );
  }

  const mutation = archiveState === "restore" ? restore : archiveState === "purge" ? del : archive;

  return (
    <div className="space-y-4">
      <DetailNavigation><Link href="/admin/locations" className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink"><ArrowLeft className="size-3"/>Back to locations</Link></DetailNavigation>

      <DetailHeader eyebrow="Branch overview" title={branch.name} avatar={<PersonAvatar name={branch.name} size="lg"/>} subtitle={[branch.address,branch.city,branch.state,branch.country].filter(Boolean).join(", ")||"No address on file"} badges={<>{branch.isHeadquarters&&<Tag tone="brand">Headquarters</Tag>}<Tag tone={branch.archivedAt?"neutral":"moss"}>{branch.archivedAt?"Archived":"Active"}</Tag></>} meta={<span className="inline-flex items-center gap-1.5"><Users className="size-3.5"/>{number(branch.memberCount??0)} assigned members</span>} primary={[canUpdate&&{id:"edit",label:"Edit branch",intent:"primary",icon:<PencilLine/>,onSelect:()=>setEditOpen(true)}]} overflow={[!branch.archivedAt&&canDelete&&{id:"archive",label:"Archive branch",onSelect:()=>setArchiveState("archive")},branch.archivedAt&&canUpdate&&{id:"restore",label:"Restore branch",onSelect:()=>setArchiveState("restore")},branch.archivedAt&&canDelete&&{id:"purge",label:"Delete forever",intent:"destructive",onSelect:()=>setArchiveState("purge")}]} />

      <DetailMetrics items={[{id:"members",label:"Assigned members",value:number(branch.memberCount??0)},{id:"hq",label:"Headquarters scope",value:branch.isHeadquarters?"Yes":"No"},{id:"changed",label:"Last changed",value:formatDate(branch.updatedAt)}]}/>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <SectionCard title="Contact information" description="Direct contact channels for this branch.">
          <DataList><FieldRow label="Email">{branch.email ? <a className="text-brand hover:underline" href={`mailto:${branch.email}`}>{branch.email}</a> : "Not available"}</FieldRow><FieldRow label="Phone">{branch.phone ? <a className="text-brand hover:underline" href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`}>{branch.phone}</a> : "Not available"}</FieldRow></DataList>
        </SectionCard>
        <SectionCard title="Location" description="The physical address on the branch record.">
          <DataList><FieldRow label="Street address">{branch.address||"Not available"}</FieldRow><FieldRow label="City / State">{[branch.city,branch.state].filter(Boolean).join(", ")||"Not available"}</FieldRow><FieldRow label="Country">{branch.country||"Not available"}</FieldRow></DataList>
        </SectionCard>
        <SectionCard title="Branch record" className="lg:col-span-2">
          <DataList><FieldRow label="Branch name">{branch.name}</FieldRow><FieldRow label="Scope">{branch.isHeadquarters?"Headquarters (church-wide access)":"Branch"}</FieldRow><FieldRow label="Created">{formatDate(branch.createdAt)}</FieldRow><FieldRow label="Last updated">{formatDate(branch.updatedAt)}</FieldRow></DataList>
        </SectionCard>
      </div>

      <BranchFormDialog open={editOpen} onOpenChange={setEditOpen} branch={branch} onSaved={() => { setEditOpen(false); toast("Branch updated."); }} />
      <ArchiveConfirmDialog
        open={!!archiveState}
        onOpenChange={(value) => !value && setArchiveState(null)}
        kind={archiveState ?? "archive"}
        entityLabel="branch"
        targetName={branch.name}
        targetId={branch.branchId}
        mutation={mutation}
        onConfirmed={() => { setArchiveState(null); toast.success("Register updated."); }}
      />
    </div>
  );
}

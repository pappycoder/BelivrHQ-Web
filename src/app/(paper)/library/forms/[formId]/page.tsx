"use client";
import { DetailHeader } from "@/components/details/detail-page";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { collectionLabel } from "@/lib/collection-label";

import { DetailNavigation } from "@/components/paper/section";



import * as React from "react";
import Link from "next/link";
import { hasLivePublicFormLink } from "@/lib/public-form-link";
import {
  ArrowLeft,
  SlidersHorizontal,
  Copy,
  Inbox,
  Link2,
  RefreshCcw,
  Users,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { SectionCard } from "@/components/paper/section";
import { StatCard, Tag } from "@/components/paper/stat";
import {
  DataList,
  EmptyState,
  FieldRow,
} from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { SubmissionsRegister } from "@/components/forms/submissions-register";
import { FormStatusDialog } from "@/components/forms/form-status-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useForm,
  useRegenerateLink,
  FIELD_TYPE_LABELS,
  FORM_STATUS_LABELS,
} from "@/hooks/use-forms";
import { formatDate } from "@/hooks/use-media";

export default function FormDetailPage({
  params,
}: {
  params: Promise<{ formId: string }>;
}) {

  const { formId } = React.use(params);
  const { can, ready } = usePermissions();
  const canUpdate = ready && can("forms:list", "update");

  const form = useForm(formId);
  const regenerate = useRegenerateLink();

  const [statusOpen, setStatusOpen] = React.useState(false);

  if (form.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-40 animate-pulse rounded bg-line" />
        <div className="h-44 animate-pulse rounded-2xl bg-line" />
      </div>
    );
  }

  if (form.isError && !isMissingRecordError(form.error)) {
    return <RecordQueryError title="Form details" error={form.error} backHref="/library/forms" backLabel="Back to forms" />;
  }

  if (form.isError || !form.data) {
    return (
      <EmptyState
        icon={<Inbox />}
        title="We couldn&apos;t find that form"
        description="It may have been deleted, or the link is old."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/library/forms">Back to forms</Link></Button>}
      />
    );
  }

  const f = form.data;
  const shareUrl = hasLivePublicFormLink(f) ? `${typeof window !== "undefined" ? window.location.origin : ""}/forms/public/${f.publicToken}` : null;

  const copyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    toast("Public link copied.");
  };

  return (
    <div className="space-y-4">
      <DetailNavigation><Link href="/library/forms" className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink">
        <ArrowLeft className="size-3" /> Library · Forms
      </Link></DetailNavigation>

      <DetailHeader eyebrow="Form overview" title={f.title} subtitle={f.description} badges={<><Tag tone={f.status==="published"?"moss":f.status==="draft"?"gold":"sky"} dot>{FORM_STATUS_LABELS[f.status]}</Tag><Tag tone={f.isPublic?"brand":"neutral"}>{f.isPublic?"Public":"Members only"}</Tag>{f.archivedAt&&<Tag tone="rose">Archived</Tag>}{f.branchName&&<Tag tone="sky">{f.branchName}</Tag>}</>}
primary={[shareUrl&&{id:"copy",label:"Copy public link",intent:"primary",icon:<Link2/>,onSelect:copyLink},canUpdate&&{id:"edit",label:"Edit in builder",href:`/library/forms/${f.id}/edit`}]}
overflow={[shareUrl&&{id:"open",label:"Open live form",href:shareUrl},shareUrl&&canUpdate&&{id:"share",label:"Share",icon:<Copy/>,onSelect:copyLink},canUpdate&&!f.archivedAt&&{id:"status",label:"Change form status",icon:<SlidersHorizontal/>,onSelect:()=>setStatusOpen(true)},canUpdate&&f.isPublic&&{id:"regenerate",label:"New link",icon:<RefreshCcw/>,pending:regenerate.isPending,confirmation:{title:"Replace public link?",subject:f.title,description:"The current public link will stop working. Share the replacement link with respondents.",destructive:true},onSelect:()=>regenerate.mutateAsync(f.id,{onSuccess:()=>toast("New link issued. The old link no longer works."),onError:()=>toast.error("Couldn't regenerate.")})},f.status==="published"&&ready&&can("forms:list","read")&&{id:"fill",label:"Open and fill as a member",href:`/library/forms/${f.id}/fill`}]} />

      {f.isPublic && !shareUrl && (
        <p role="status" className="text-sm text-ink-soft">
          {f.archivedAt
            ? "Restore this form before sharing its public link."
            : f.status === "draft"
              ? "Publish this form to activate its public link."
              : "Reopen this form to activate its public link."}
        </p>
      )}

      <div data-detail-metrics className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Answers" value={f.submissionCount ?? 0} tone="brand" icon={<Inbox className="size-4" />} />
        <StatCard label="Questions" value={f.fields?.length ?? 0} tone="moss" icon={<Users className="size-4" />} deltaLabel={f.uniqueField ? "one response per person" : "unlimited responses"} />
        <div className="paper-card flex flex-col justify-between gap-3 p-5"><span className="rule-label">Response limit</span><p className="font-display text-2xl font-semibold">{f.submissionLimit ?? "Unlimited"}</p><p className="text-sm text-ink-soft">{f.submissionLimit ? "Maximum responses accepted" : "No submission cap"}</p></div>
      </div>

      <div className="space-y-4">
        <SubmissionsRegister key={f.id} form={f} />

        <aside className="grid gap-4 md:grid-cols-2">
          <SectionCard eyebrow="Questions" title={`${f.fields?.length ?? 0} ${collectionLabel(f.fields?.length ?? 0, "fields")}`} bodyClassName="p-0">
            <div className="divide-y divide-line/70">
              {(f.fields ?? []).map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="min-w-0 break-words font-medium">{field.label}</span>
                  <span className="shrink-0 text-ink-faint">
                    {FIELD_TYPE_LABELS[field.type] ?? field.type}
                    {field.required ? <span className="text-rose"> *</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Response settings" description="Submission rules and form record."><DataList>
            <FieldRow label="Unique field">{f.uniqueField ?? "Not available"}</FieldRow>
            <FieldRow label="Submission limit">{f.submissionLimit ?? "none"}</FieldRow>
            <FieldRow label="Template">{f.isTemplate ? "Yes" : "No"}</FieldRow>
            <FieldRow label="Created">{formatDate(f.createdAt)}</FieldRow>
          </DataList></SectionCard>
        </aside>
      </div>

      {statusOpen && <FormStatusDialog key={f.id} form={f} onClose={() => setStatusOpen(false)} />}
    </div>
  );
}

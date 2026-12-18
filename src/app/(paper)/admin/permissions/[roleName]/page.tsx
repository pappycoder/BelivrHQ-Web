"use client";
import { DetailHeader } from "@/components/details/detail-page";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { DetailNavigation, SectionCard } from "@/components/paper/section";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  RotateCcw,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { StatCard, Tag } from "@/components/paper/stat";
import { EmptyState } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionMatrixEditor } from "@/components/roles/permission-matrix-editor";
import { ResetRoleDialog } from "@/components/roles/reset-role-dialog";
import { confirmDiscardChanges, useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useRolePermissions,
  useAllPermissions,
  useSetRolePermissions,
  useResetRoleToDefaults,
  PROTECTED_ADMIN_PERMISSIONS,
  getRoleLabel,
  type Permission,
} from "@/hooks/use-roles";

export default function RoleMatrixPage({
  params,
}: {
  params: Promise<{ roleName: string }>;
}) {
  const { roleName } = React.use(params);
  const { can, ready } = usePermissions();
  const canRead = ready && can("roles", "read");
  const canManage = ready && can("roles", "update");

  const role = useRolePermissions(roleName);
  const all = useAllPermissions();
  const setPermissions = useSetRolePermissions(roleName);
  const reset = useResetRoleToDefaults(roleName);
  const [resetOpen,setResetOpen]=React.useState(false);

  const [selectedIds, setSelectedIds] = React.useState<Set<string> | null>(null);

  React.useEffect(() => {
    if (role.data && !selectedIds) {
      setSelectedIds(new Set(role.data.permissions.map((p) => p.id)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role.data]);

  const grantedIds = React.useMemo(
    () => new Set((role.data?.permissions ?? []).map((p) => p.id)),
    [role.data],
  );
  const isOwned = !!role.data?.isChurchOwned;
  const locked = roleName === "super_admin";
  const blockedFromRemovalIds = React.useMemo(() => {
    if (roleName !== "church_admin") return new Set(role.data?.baselinePermissionIds ?? []);
    const names = new Set(PROTECTED_ADMIN_PERMISSIONS);
    return new Set([...(role.data?.baselinePermissionIds ?? []), ...(all.data ?? []).filter((p) => names.has(p.name)).map((p) => p.id)]);
  }, [all.data, roleName, role.data]);

  const current = selectedIds ?? new Set<string>();
  const addedCount = [...current].filter((id) => !grantedIds.has(id)).length;
  const removedCount = [...grantedIds].filter((id) => !current.has(id)).length;
  const isDirty = addedCount > 0 || removedCount > 0;
  useUnsavedChanges(isDirty);

  const handleToggle = (permission: Permission, next: boolean) => {
    if (!canManage) {
      toast("Your role can view the matrix, but only roles:update can change it.");
      return;
    }
    if (locked) {
      toast("The platform admin role is locked.");
      return;
    }
    // Templates are additive-only: global defaults cannot be revoked here.
    if (!next && !isOwned && role.data?.defaultPermissionIds?.includes(permission.id)) {
      toast(`${permission.name} comes from the global role defaults; custom roles can change it.`);
      return;
    }
    if (!next && blockedFromRemovalIds?.has(permission.id)) {
      toast("This permission is required for shared workspace and account access.");
      return;
    }
    setSelectedIds((prev) => {
      const set = new Set(prev ?? grantedIds);
      if (next) set.add(permission.id);
      else set.delete(permission.id);
      return set;
    });
  };

  const save = () => {
    setPermissions.mutate([...current], {
      onSuccess: (updated) => {
        setSelectedIds(new Set(updated.permissions.map((p) => p.id)));
        toast.success(`Permissions saved for ${getRoleLabel(roleName)}.`);
      },
      onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't save the permissions.")),
    });
  };

  const cancel = async () => {
    if (await confirmDiscardChanges()) setSelectedIds(new Set(grantedIds));
  };

  if (!canRead) {
    return (
      <EmptyState
        title="Roles need the roles grant"
        description="Your role cannot read or change permission sets."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/admin/permissions">Back to roles</Link></Button>}
      />
    );
  }

  if (role.isError && !isMissingRecordError(role.error)) {
    return <RecordQueryError title="Role details" error={role.error} backHref="/admin/permissions" backLabel="Back to roles" />;
  }

  if (role.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (role.isError || !role.data) {
    return (
      <EmptyState
        icon={<ShieldCheck />}
        title="We couldn&apos;t open that role"
        description="It may have been removed, or the link is old."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/admin/permissions">Back to roles</Link></Button>}
      />
    );
  }

  if (!selectedIds) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  const label = role.data.label || getRoleLabel(roleName);

  return (
    <div className="space-y-6 pb-24">
      <div className="space-y-5">
        <DetailNavigation><Link href="/admin/permissions" className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink">
          <ArrowLeft className="size-3" /> Admin · Roles
        </Link></DetailNavigation>
        <DetailHeader eyebrow="Role & access" title={label} subtitle={role.data.description||"No description."} overflow={[canManage&&!locked&&role.data.isCustomized&&!isDirty&&{id:"reset",label:"Reset to global defaults",icon:<RotateCcw/>,intent:"destructive",onSelect:()=>setResetOpen(true)}]} badges={<>{locked&&<Tag tone="neutral">Locked</Tag>}{isOwned?<Tag tone="sky">Custom</Tag>:role.data.isCustomized?<Tag tone="gold">Customized</Tag>:<Tag tone="moss">Default</Tag>}</>}/>
      </div>

      <div data-detail-metrics className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Permissions granted" value={role.data.permissions.length} tone="brand" icon={<ShieldCheck className="size-4" />} />
        <StatCard label="Available permissions" value={all.data?.length ?? 0} tone="moss" />
        <StatCard label="Added this session" value={addedCount} tone="gold" deltaLabel={isDirty ? "Not yet saved" : "No draft changes"} />
        <StatCard label="Removed this session" value={removedCount} tone="rose" deltaLabel={isDirty ? "Not yet saved" : "No draft changes"} />
      </div>

      <SectionCard title="Permission matrix" description={locked?"The platform admin role is read-only.":!canManage?"Your role can view this matrix. Changes require the roles update grant.":isOwned?"This role owns its permission set. Changes apply when saved.":"Additions apply to this church; inherited global defaults remain protected."}>
        <p className="mb-4 text-sm text-muted-foreground">Every active staff role includes workspace access, its own account, notification settings and branch details within the person’s existing scope. These protected permissions cannot be removed. Members, giving and administration still need separate grants.</p><div data-tour-role-matrix><PermissionMatrixEditor allPermissions={all.data??[]} grantedIds={grantedIds} selectedIds={current} locked={locked||!canManage} blockedFromRemovalIds={new Set([...(blockedFromRemovalIds??[]),...(!isOwned?(role.data.defaultPermissionIds??[]):[])])} onToggle={handleToggle}/></div>
      </SectionCard>

      <ResetRoleDialog open={resetOpen} onOpenChange={setResetOpen} roleName={roleName} isPending={reset.isPending} onConfirm={()=>reset.mutate(undefined,{onSuccess:()=>{setResetOpen(false);setSelectedIds(null);toast.success("Role restored to the global template.");},onError:e=>toast.error(getToastErrorMessage(e,"Couldn't reset the role."))})}/>

      {isDirty && !locked ? (
        <div data-workspace-bottom-actions className="sticky bottom-4 z-50 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-5 py-3 shadow-lg">
          <p className="text-sm">
            <span className="num font-semibold text-moss">+{addedCount}</span>
            <span className="text-ink-faint"> · </span>
            <span className="num font-semibold text-rose">−{removedCount}</span>
            <span className="ml-2 text-ink-faint">unsaved</span>
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 rounded-full text-sm" onClick={cancel}>
              <X className="size-3" /> Discard
            </Button>
            <Button size="sm" className="h-8 gap-1.5 rounded-full text-sm" disabled={setPermissions.isPending} onClick={save}>
              {setPermissions.isPending ? <Save className="size-3 animate-pulse" /> : <Check className="size-3" />} Save permissions
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

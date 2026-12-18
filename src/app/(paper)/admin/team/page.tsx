"use client";
import { useBranchesList } from "@/hooks/use-branches";
import { useStaffRoleOptions } from "@/hooks/use-users";
import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { useListFilterState } from "@/hooks/use-list-filter-state";


import { PageQueryError } from "@/components/shared/page-query-error";

import { UserStatusBadge } from "@/components/users/user-status-badge";
import { formatRecordDateTime } from "@/lib/record-date";

import { ListToolbar } from "@/components/shared/list-toolbar";

import { StaggerGroup,StaggerItem } from "@/components/paper/motion/primitives";
import {
EmptyState,
FilterChip,
ListPaginationFooter,
ManageHeading,
PersonAvatar,
RowActions,
SearchField,
ViewToggle,
type RowAction,
} from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard,Tag } from "@/components/paper/stat";
import { ExportDropdown } from "@/components/shared/export-dropdown";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteUserDialog } from "@/components/users/delete-user-dialog";
import { UserFormDialog } from "@/components/users/user-form-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { resolveRoleLabel,useRoleLabelMap } from "@/hooks/use-roles";
import { useDeactivateUser,useDeleteUser,useUsers,type UserProfile } from "@/hooks/use-users";
import { api } from "@/lib/api";
import { fetchAllPages,listUrl } from "@/lib/export-all";
import type { ExportColumn } from "@/lib/export-utils";
import {
ArrowUpRight,
LayoutGrid,
Mail,
PauseCircle,
Rows3,
ShieldCheck,
Trash2,
UserPlus,
Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

const PAGE_SIZE = 12;

const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "roles", label: "Roles" },
  { key: "branch", label: "Branch" },
  { key: "status", label: "Status" },
  { key: "mfa", label: "Two-factor" },
  { key: "lastSignIn", label: "Last sign-in" },
];

function exportRows(rows: UserProfile[], labelMap: Map<string, string>) {
  return rows.map((u) => ({
    name: `${u.firstName} ${u.lastName}`,
    email: u.email ?? "",
    roles: u.role.map((r) => resolveRoleLabel(r, labelMap)).join(", "),
    branch: u.branch?.name ?? "",
    status: u.status,
    mfa: u.mfaEnabled ? "on" : "off",
    lastSignIn: u.lastSignInAt?.slice(0, 10) ?? "",
  }));
}

export default function AdminTeamPage() {
  const router = useRouter();
  const { can, ready } = usePermissions();
  const canInvite = ready && can("users", "create");
  const canUpdate = ready && can("users", "update");
  const canDelete = ready && can("users", "delete");
  const labelMap = useRoleLabelMap();
  const bulkDelete = useDeleteUser();
  const bulkDeactivate = useDeactivateUser();

  const [query, setQuery] = useListFilterState("query", "");
  const [search, setSearch] = useListFilterState("search", "");
  const [role, setRole] = useListFilterState("role", "");
  const [branchId, setBranchId] = useListFilterState("branchId", "");
  const roles = useStaffRoleOptions();
  const branches = useBranchesList({limit:100}, {enabled: ready && can("branches", "read")});
  const [status, setStatus] = useListFilterState("status", "");
  const [view, setView] = useListFilterState<"table" | "cards">("view", "table");
  const [page, setPage] = useListFilterState("page", 1);
  const [perPage, setPerPage] = useListFilterState("perPage", PAGE_SIZE);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [roleTarget, setRoleTarget] = React.useState<UserProfile | null>(null);
  const [deleteState, setDeleteState] = React.useState<{ users: UserProfile[]; mode: "delete" | "deactivate" } | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => { setSearch(query); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [query, setPage, setSearch]);

  const users = useUsers({
    page,
    limit: perPage,
    search: search || undefined,
    status: (status || undefined) as "active" | "inactive" | undefined,
    role: role || undefined,
    branchId: branchId || undefined,
    sortBy: "first_name",
    sortOrder: "asc",
  });

  const rows = users.data?.data ?? [];
  const total = users.data?.meta?.total ?? 0;

  const fetchAllExport = React.useCallback(async () => {
    const all = await fetchAllPages<UserProfile>((p) =>
      api.get(listUrl("/profiles", {
        page: p,
        limit: 100,
        search: search || undefined,
        status: status || undefined,
        role: role || undefined,
        branchId: branchId || undefined,
      })),
    );
    return exportRows(all, labelMap);
  }, [search, status, role, branchId, labelMap]);

  // One Manage grammar shared by the table rows and the cards.
  const manageActions = (member: UserProfile): (RowAction | false | "" | undefined)[] => [
    { label: "Open full record", icon: <ArrowUpRight />, href: `/admin/team/${member.profileId}` },
    canUpdate && { label: `Change ${member.firstName}'s roles`, icon: <ShieldCheck />, onSelect: () => setRoleTarget(member) },
    canDelete && member.status === "active" && {
      label: "Pause access",
      icon: <PauseCircle />,
      tone: "warning",
      onSelect: () => setDeleteState({ users: [member], mode: "deactivate" }),
      bulk: { key: "deactivate", label: "Pause selected accounts", destructive: true, run: () => bulkDeactivate.mutateAsync(member.profileId) },
    },
    canDelete && member.status !== "active" && {
      label: "Remove from workspace",
      icon: <Trash2 />,
      tone: "danger",
      onSelect: () => setDeleteState({ users: [member], mode: "delete" }),
      bulk: { key: "delete", label: "Remove selected accounts", destructive: true, run: () => bulkDelete.mutateAsync(member.profileId) },
    },
  ];

  if (users.isError) return <PageQueryError title="Team members" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin · Team"
        title="The people behind the desk."
        description="Everyone who can sign in to this workspace, including staff, leads, and trusted volunteers."
        actions={
          <>
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-full border-line bg-card text-sm">
              <Link href="/admin/permissions">
                <ShieldCheck className="size-3.5" /> Roles
              </Link>
            </Button>
            <ExportDropdown
              tableId="team"
              columns={EXPORT_COLUMNS}
              data={exportRows(rows, labelMap)}
              title="Team"
              filename="team-export"
              disabled={!rows.length}
              fetchAllRows={fetchAllExport}
            />
            {canInvite ? (
              <Button className="h-9 gap-1.5 rounded-full text-sm" onClick={() => setInviteOpen(true)}>
                <UserPlus className="size-3.5" /> Invite someone
              </Button>
            ) : null}
          </>
        }
      />

      <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Seats filled" value={total} tone="brand" icon={<Users className="size-4" />} />
        <StatCard label="Active this page" value={rows.filter((u) => u.status === "active").length} tone="moss" />
        <StatCard label="Two-factor on" value={rows.filter((u) => u.mfaEnabled).length} tone="gold" deltaLabel="this page" />
        <StatCard label="Admin HQ" value={rows.filter((u) => u.isAdminHq).length} tone="sky" deltaLabel="cross-branch readers" />
      </CompactListSummary>

      <ListToolbar filterLabel="Staff status"
 search={<SearchField value={query} onChange={setQuery} placeholder="Search name or email…" className="w-full max-w-xs" />}
 controls={<>
<ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table", icon: <Rows3 /> },
              { value: "cards", label: "Cards", icon: <LayoutGrid /> },
            ]}
          />
</>}
>
<label className="flex items-center gap-2 text-sm">Role<select aria-label="Filter staff by role" className="h-9 rounded-full border border-line bg-card px-3" value={role} onChange={(e)=>{setRole(e.target.value);setPage(1);}}><option value="">All roles</option>{(roles.data ?? []).map(r=><option key={r.value} value={r.value}>{r.label || resolveRoleLabel(r.value, labelMap)}</option>)}</select></label>
{branches.data && <label className="flex items-center gap-2 text-sm">Branch<select aria-label="Filter staff by branch" className="h-9 rounded-full border border-line bg-card px-3" value={branchId} onChange={(e)=>{setBranchId(e.target.value);setPage(1);}}><option value="">All branches</option>{branches.data.data.map(b=><option key={b.branchId} value={b.branchId}>{b.name}</option>)}</select></label>}
<FilterChip active={status === ""} onClick={() => { setStatus(""); setPage(1); }}>All</FilterChip>
<FilterChip active={status === "active"} onClick={() => { setStatus("active"); setPage(1); }}>Active</FilterChip>
<FilterChip active={status === "inactive"} onClick={() => { setStatus("inactive"); setPage(1); }}>Paused</FilterChip>
</ListToolbar>

      {users.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="Nobody has a seat yet"
          description="Invite the first team member. Roles decide what they can reach."
          action={canInvite ? <Button size="sm" variant="outline" className="rounded-full border-line text-sm" onClick={() => setInviteOpen(true)}>Send the first invite</Button> : undefined}
        />
      ) : (
        <>
          {view === "table" ? (
            <div className="paper-card overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <RegisterListAdapter className="min-w-[720px]" tableId="admin-team-1" records={rows ?? []} recordKey="profileId">
                  <div className="rule-label grid grid-cols-[minmax(0,1.8fr)_minmax(0,1.1fr)_1fr_0.9fr_0.9fr_auto] items-center gap-3 border-b border-line px-5 py-2.5">
                    <span>Person</span>
                    <span>Roles</span>
                    <span>Branch</span>
                    <span>Status</span>
                    <span>Last sign-in</span>
                    <ManageHeading />
                  </div>
                  <div className="divide-y divide-line/70">
                    {rows.map((member) => (
                      <div key={member.profileId} className="group grid grid-cols-[minmax(0,1.8fr)_minmax(0,1.1fr)_1fr_0.9fr_0.9fr_auto] items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/40">
                        <button type="button" onClick={() => router.push(`/admin/team/${member.profileId}`)} className="flex min-w-0 items-center gap-3 text-left">
                          <PersonAvatar name={`${member.firstName} ${member.lastName}`} src={member.avatarUrl} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{member.firstName} {member.lastName}</span>
                            <span className="block truncate text-xs text-ink-faint">{member.email ?? "No email on file"}</span>
                          </span>
                        </button>
                        <span className="truncate text-sm text-ink-soft">
                          {member.role.map((r) => resolveRoleLabel(r, labelMap)).join(" · ") || "No role assigned"}
                        </span>
                        <span className="truncate text-sm text-ink-soft">{member.branch?.name ?? "Not available"}</span>
                        <span>
                          <UserStatusBadge status={member.status} />
                          {member.isAdminHq ? <Tag tone="sky" className="ml-1">HQ</Tag> : null}
                        </span>
                        <span className="num text-xs text-ink-faint">
                          {member.lastSignInAt ? formatRecordDateTime(member.lastSignInAt) : "Never signed in"}
                        </span>
                        <div className="flex justify-end">
                          <RowActions actions={manageActions(member)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </RegisterListAdapter>
              </div>
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((member) => (
                <StaggerItem key={member.profileId} className="min-w-0">
                  <div className="paper-card flex h-full min-w-0 flex-col rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => router.push(`/admin/team/${member.profileId}`)} className="flex min-w-0 items-center gap-3 text-left">
                        <PersonAvatar name={`${member.firstName} ${member.lastName}`} src={member.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{member.firstName} {member.lastName}</p>
                          <p className="truncate text-sm text-ink-faint">{member.role.map((r) => resolveRoleLabel(r, labelMap)).join(" · ") || "No role assigned"}</p>
                        </div>
                      </button>
                      <RowActions reveal={false} actions={manageActions(member)} />
                    </div>
                    <p className="mt-2 truncate text-xs text-ink-faint">{member.email ?? "No email on file"}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs text-ink-faint">
                      <span className="flex items-center gap-1.5">
                        <UserStatusBadge status={member.status} />
                        {member.isAdminHq ? <Tag tone="sky">HQ</Tag> : null}
                        {member.branch ? <span className="truncate">· {member.branch.name}</span> : null}
                      </span>
                      <span>{member.lastSignInAt ? formatRecordDateTime(member.lastSignInAt) : "Never signed in"}</span>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}

          <div className="paper-card rounded-2xl">
            <ListPaginationFooter
              page={page}
              perPage={perPage}
              total={total}
              onPageChange={setPage}
              onPerPageChange={setPerPage}
              itemName="seats"
              pending={users.isFetching}
            />
          </div>
        </>
      )}

      <UserFormDialog open={inviteOpen} onOpenChange={setInviteOpen} mode="invite" />
      <UserFormDialog open={!!roleTarget} onOpenChange={(value) => !value && setRoleTarget(null)} mode="edit-role" user={roleTarget ?? undefined} />
      <DeleteUserDialog
        open={!!deleteState?.users.length}
        onOpenChange={(value) => !value && setDeleteState(null)}
        users={deleteState?.users ?? []}
        mode={deleteState?.mode ?? "deactivate"}
      />

      <p className="flex items-center justify-center gap-1.5 text-xs text-ink-faint">
        <Mail className="size-3" /> Invitations arrive by email; recipients choose their own password before their first sign-in.
      </p>
    </div>
  );
}

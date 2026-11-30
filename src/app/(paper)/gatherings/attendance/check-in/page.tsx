"use client";
import { AttendanceDeskDetails } from "@/components/attendance/attendance-desk-details";
import { AttendanceArrivals } from "@/components/attendance/attendance-arrivals";
import { AttendanceVisitorRoster } from "@/components/attendance/attendance-visitor-roster";

import {
  confirmDiscardChanges,
  useUnsavedChanges,
} from "@/hooks/use-unsaved-changes";

import { LoadingState } from "@/components/shared/loading-state";

import * as React from "react";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { PageHeader } from "@/components/paper/section";

import { CheckInDatePicker } from "@/components/paper/check-in-date";
import {
  EmptyState,
  FilterChip,
  SearchField,
} from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";

import { GeneralAttendancePanel } from "@/components/attendance/general-attendance-panel";
import { TabsContent } from "@/components/ui/tabs";
import { AttendanceWorkspace } from "@/components/attendance/attendance-workspace";
import { AttendanceRosterTable } from "@/components/attendance/attendance-roster-table";
import { AttendanceSelectionBar } from "@/components/attendance/attendance-selection-bar";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useAttendanceServices,
  useAttendanceRecords,
  useRecordBulkAttendance,
  useCanViewGeneralAttendance,
  ATTENDANCE_CATEGORIES,
  type AttendanceCategory,
} from "@/hooks/use-attendance";
import { type MemberListResponse } from "@/hooks/use-members";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

import {
  defaultServiceDate,
  serviceOccursOn,
  todayKey,
  type ServiceSchedule,
} from "@/lib/schedule-occurrence";

function defaultCategory(serviceCategory?: string): AttendanceCategory {
  if (serviceCategory === "children") return "children";
  if (serviceCategory === "adult") return "adult";
  return "unspecified";
}

export default function AttendanceCheckInPage() {
  const { can, ready } = usePermissions();
  const canCheckIn = ready && can("attendance:checkin", "create");

  const services = useAttendanceServices(
    { limit: 100, isActive: true, page: 1 },
    { enabled: ready },
  );
  const serviceList = services.data?.data ?? [];
  const [serviceId, setServiceId] = React.useState("");
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("service") ?? params.get("serviceId");
    if (requested) setServiceId(requested);
  }, []);
  const activeId = serviceId || serviceList[0]?.serviceId || "";
  const activeService = serviceList.find((s) => s.serviceId === activeId);

  const activeSchedule = React.useMemo<ServiceSchedule>(
    () => ({
      recurrence: activeService?.recurrence,
      dayOfWeek: activeService?.dayOfWeek,
      startsOn: activeService?.startsOn,
      endsOn: activeService?.endsOn,
    }),
    [activeService],
  );
  const occursOn = React.useCallback(
    (date: string) => serviceOccursOn(activeSchedule, date),
    [activeSchedule],
  );
  const [attendanceDate, setAttendanceDate] = React.useState(() => todayKey());
  const datedService = React.useRef("");

  React.useEffect(() => {
    if (!activeService || datedService.current === activeService.serviceId) {
      return;
    }
    datedService.current = activeService.serviceId;
    setAttendanceDate(defaultServiceDate(activeSchedule));
  }, [activeService, activeSchedule]);

  const dayBounds = React.useMemo(
    () => ({
      startDate: `${attendanceDate}T00:00:00.000Z`,
      endDate: `${attendanceDate}T23:59:59.999Z`,
    }),
    [attendanceDate],
  );

  const [tab, setTab] = React.useState<"roster" | "walkin">("roster");
  const [headcountDirty, setHeadcountDirty] = React.useState(false);
  const [headcountBusy, setHeadcountBusy] = React.useState(false);
  const canSeeReported = useCanViewGeneralAttendance("service");
  const [query, setQuery] = React.useState("");
  const [category, setCategory] =
    React.useState<AttendanceCategory>("unspecified");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [editable, setEditable] = React.useState(false);
  const [savingRoster, setSavingRoster] = React.useState(false);
  const [visitorCount, setVisitorCount] = React.useState<number>();
  const [visitorDirty, setVisitorDirty] = React.useState(false);
  const [visitorBusy, setVisitorBusy] = React.useState(false);

  const rosterQuery = query.trim().toLowerCase();
  const roster = useInfiniteQuery({
    queryKey: ["attendance-live-roster", activeService?.branchId, rosterQuery],
    enabled: canCheckIn && !!activeService,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({
        page: String(pageParam),
        limit: "100",
        status: "active",
      });
      if (activeService?.branchId)
        params.set("branchId", activeService.branchId);
      if (rosterQuery) params.set("search", rosterQuery);
      return api.get<MemberListResponse>(`/members?${params}`, { signal });
    },
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPageParam * 100 < (lastPage.meta?.total ?? 0)
        ? lastPageParam + 1
        : undefined,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === activeService?.branchId
        ? previous
        : undefined,
  });
  const rosterPeople = React.useMemo(
    () => [
      ...new Map(
        (roster.data?.pages.flatMap((page) => page.data) ?? []).map(
          (member) => [member.memberId, member],
        ),
      ).values(),
    ],
    [roster.data],
  );
  const people = React.useMemo(
    () =>
      rosterQuery
        ? rosterPeople.filter((member) =>
            `${member.firstName} ${member.lastName} ${member.phone ?? ""} ${member.email ?? ""}`
              .toLowerCase()
              .includes(rosterQuery),
          )
        : rosterPeople,
    [rosterPeople, rosterQuery],
  );
  const recent = useAttendanceRecords({
    serviceId: activeId,
    limit: 200,
    ...dayBounds,
  });
  const recordBulk = useRecordBulkAttendance();

  React.useEffect(() => {
    setSelected(new Set());
    setEditable(false);
    setQuery("");
  }, [activeId, attendanceDate]);

  React.useEffect(() => {
    if (activeService?.category)
      setCategory(defaultCategory(activeService.category));
  }, [activeService?.category]);

  const checkedInIds = new Set(
    (recent.data?.data ?? [])
      .filter((r) => !r.visitorId && !r.visitorName)
      .map((r) => r.memberId)
      .filter(Boolean) as string[],
  );

  const checkedInVisitorIds = new Set(
    (recent.data?.data ?? [])
      .map((record) => record.visitorId)
      .filter((id): id is string => !!id),
  );

  const toggle = (memberId: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });

  const doBulk = async () => {
    if (
      !activeService ||
      !attendanceDate ||
      !selected.size ||
      !editable ||
      savingRoster
    )
      return;
    setSavingRoster(true);
    let recorded = 0,
      skipped = 0;
    try {
      let failed = 0;
      const ids = [...selected];
      for (let start = 0; start < ids.length; start += 200) {
        const batch = ids.slice(start, start + 200);
        const result = await recordBulk.mutateAsync({
          serviceId: activeId,
          records: batch.map((memberId) => ({ memberId })),
          category,
          source: "self",
          attendanceDate,
        });
        recorded += result.recorded;
        skipped += result.skipped ?? 0;
        const failedIds = new Set(
          (result.errors ?? []).map((error) => batch[error.index]),
        );
        failed += failedIds.size;
        setSelected(
          (previous) =>
            new Set(
              [...previous].filter(
                (id) => !batch.includes(id) || failedIds.has(id),
              ),
            ),
        );
      }
      if (failed) {
        toast.error(
          `${recorded} checked in. ${failed} remain selected for review and retry.`,
        );
        return;
      }
      setEditable(false);
      toast.success(
        `${recorded} checked in${skipped ? `, ${skipped} already recorded` : ""}.`,
      );
    } catch (error) {
      toast.error("Check-in could not be completed", {
        description: `${recorded} saved. Remaining people stay selected. ${getToastErrorMessage(error, "Please retry.")}`,
      });
    } finally {
      setSavingRoster(false);
    }
  };

  const saving =
    savingRoster || headcountBusy || recordBulk.isPending || visitorBusy;
  const hasUnsavedEntry = selected.size > 0 || headcountDirty || visitorDirty;
  useUnsavedChanges(hasUnsavedEntry && !saving);
  const changeContext = async (change: () => void) => {
    if (saving) return;
    const hasDraft = selected.size > 0 || headcountDirty || visitorDirty;
    if (hasDraft && !(await confirmDiscardChanges(true))) return;
    setSelected(new Set());
    setVisitorDirty(false);
    setHeadcountDirty(false);
    change();
  };

  if (!canCheckIn) {
    return (
      <EmptyState
        icon={<ScanLine />}
        title="Check-in needs the attendance grant"
        description="Your role can read attendance but not record it."
        action={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full border-line text-sm"
          >
            <Link href="/gatherings/attendance">Back to attendance</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gatherings · Services"
        title="Service attendance"
        description="Choose your gathering, then how you want to record attendance."
        actions={
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CheckInDatePicker
              value={attendanceDate}
              onChange={(date) => changeContext(() => setAttendanceDate(date))}
              occursOn={occursOn}
              disabled={!activeService || saving}
            />
            <select
              value={activeId}
              disabled={saving}
              onChange={(event) => {
                const value = event.target.value;
                void changeContext(() => setServiceId(value));
              }}
              className="h-10 max-w-full min-w-0 rounded-xl border border-line bg-card px-3 text-sm outline-none sm:min-w-[210px]"
              aria-label="Choose service"
            >
              {serviceList.map((service) => (
                <option key={service.serviceId} value={service.serviceId}>
                  {service.name}
                </option>
              ))}
              {!serviceList.length && <option>No active services</option>}
            </select>
          </div>
        }
      />
      <AttendanceWorkspace
        desk
        peopleCount={tab === "walkin" ? visitorCount : people.length}
        name={activeService?.name ?? "Choose a gathering"}
        scope="Service"
        canSeeHeadcount={canSeeReported}
        busy={saving}
        sidebar={
          <AttendanceDeskDetails
            name={activeService?.name ?? "Choose a service"}
            contextType="service"
            contextId={activeId}
            branchId={activeService?.branchId}
            attendanceDate={attendanceDate}
            canSeeHeadcount={canSeeReported}
            namedCount={recent.data?.meta.total}
            namedError={recent.isError}
            expected={roster.data?.pages[0]?.meta.total}
            expectedLabel={rosterQuery ? "Matching members" : "Active members"}
          >
            <AttendanceArrivals
              records={recent.data?.data ?? []}
              loading={recent.isLoading}
              error={recent.isError}
              refreshing={recent.isFetching}
              onRefresh={() => void recent.refetch()}
            />
          </AttendanceDeskDetails>
        }
      >
        <TabsContent
          value="individual"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-5">
            <FilterChip
              active={tab === "roster"}
              onClick={() => setTab("roster")}
            >
              Members roster
            </FilterChip>
            <FilterChip
              active={tab === "walkin"}
              onClick={() => setTab("walkin")}
            >
              Visitors
            </FilterChip>
          </div>
          <div
            className="flex flex-wrap items-center gap-2 p-4 sm:px-5"
            aria-label="Check-in category"
          >
            <span className="text-sm font-medium text-ink-muted">
              Attendance category
            </span>
            {ATTENDANCE_CATEGORIES.map((item) => (
              <FilterChip
                key={item.value}
                active={category === item.value}
                onClick={() => setCategory(item.value)}
              >
                {item.label}
              </FilterChip>
            ))}
          </div>
          <div hidden={tab !== "roster"}>
            <div className="px-4 pb-3 sm:px-5">
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Search people…"
                className="w-full sm:max-w-xs"
              />
            </div>
            {roster.isError ? (
              <div role="alert" className="p-4 text-sm">
                The roster could not be loaded.{" "}
                <Button variant="outline" onClick={() => roster.refetch()}>
                  Retry roster
                </Button>
              </div>
            ) : roster.isLoading ? (
              <LoadingState label="Loading roster" variant="table" rows={4} />
            ) : (
              <AttendanceRosterTable
                compact
                rows={people.map((member) => ({
                  id: member.memberId,
                  name: `${member.firstName} ${member.lastName}`,
                  detail: member.phone,
                  recorded: checkedInIds.has(member.memberId),
                }))}
                selected={selected}
                editable={editable}
                busy={saving}
                onEdit={() => setEditable(true)}
                onCancel={async () => {
                  if (selected.size && !(await confirmDiscardChanges(true)))
                    return;
                  setSelected(new Set());
                  setEditable(false);
                }}
                onToggle={toggle}
                onSelectAll={(ids, checked) =>
                  setSelected((previous) => {
                    const next = new Set(previous);
                    ids.forEach((id) =>
                      checked ? next.add(id) : next.delete(id),
                    );
                    return next;
                  })
                }
              />
            )}
            {roster.hasNextPage && (
              <Button
                variant="ghost"
                size="sm"
                className="m-3"
                disabled={roster.isFetching || saving}
                onClick={() => void roster.fetchNextPage()}
              >
                Load more members
              </Button>
            )}
            <AttendanceSelectionBar
              editable={editable}
              count={selected.size}
              busy={saving}
              disabled={!activeService}
              onSave={doBulk}
              onClear={() => setSelected(new Set())}
            />
          </div>
          <div hidden={tab !== "walkin"}>
            <AttendanceVisitorRoster
              contextType="service"
              contextId={activeId}
              branchId={activeService?.branchId}
              attendanceDate={attendanceDate}
              category={category}
              recordedIds={checkedInVisitorIds}
              busy={saving}
              active={tab === "walkin"}
              onCountChange={setVisitorCount}
              onDirtyChange={setVisitorDirty}
              onBusyChange={setVisitorBusy}
            />
          </div>
        </TabsContent>
        {canSeeReported && (
          <TabsContent
            value="general"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <div data-attendance-headcount>
              {activeService ? (
                <GeneralAttendancePanel
                  key={`${activeId}:${attendanceDate}`}
                  onDirtyChange={setHeadcountDirty}
                  onBusyChange={setHeadcountBusy}
                  service={activeService}
                  requireService
                  entryMode="inline"
                  showRecords={false}
                  attendanceDate={attendanceDate}
                  occursOn={occursOn}
                />
              ) : (
                <p className="p-5 text-sm text-ink-muted">
                  Create a service first. Headcount is reported per service.
                </p>
              )}
            </div>
          </TabsContent>
        )}
      </AttendanceWorkspace>
    </div>
  );
}

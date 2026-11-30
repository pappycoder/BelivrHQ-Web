"use client";
import { AttendanceDeskDetails } from "@/components/attendance/attendance-desk-details";
import { AttendanceArrivals } from "@/components/attendance/attendance-arrivals";
import { AttendanceVisitorRoster } from "@/components/attendance/attendance-visitor-roster";

import {
  confirmDiscardChanges,
  useUnsavedChanges,
} from "@/hooks/use-unsaved-changes";

import {
  EventPicker,
  useEventPickerEvents,
} from "@/components/events/event-picker";
import { LoadingState } from "@/components/shared/loading-state";

import * as React from "react";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { PageHeader } from "@/components/paper/section";
import { PageTour, type TourStep } from "@/components/tours/page-tour";
import { useCurrentProfile } from "@/hooks/use-profile";

import { CheckInDatePicker } from "@/components/paper/check-in-date";
import {
  EmptyState,
  FilterChip,
  SearchField,
} from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";

import { TabsContent } from "@/components/ui/tabs";
import { AttendanceWorkspace } from "@/components/attendance/attendance-workspace";
import { AttendanceRosterTable } from "@/components/attendance/attendance-roster-table";
import { AttendanceSelectionBar } from "@/components/attendance/attendance-selection-bar";
import { GeneralAttendancePanel } from "@/components/attendance/general-attendance-panel";
import { usePermissions } from "@/hooks/use-permissions";
import { useCanViewGeneralAttendance } from "@/hooks/use-attendance";
import {
  useEventRegistrations,
  useEventAttendance,
  useBulkCheckIn,
  type EventItem,
} from "@/hooks/use-events";
import {
  dayKey,
  defaultEventDate,
  eventOccursOn,
  todayKey,
  type EventSchedule,
} from "@/lib/schedule-occurrence";

const CHECK_IN_TOUR_STEPS: TourStep[] = [
  {
    target: ".event-checkin-tour-heading",
    title: "Run the event attendance desk",
    description:
      "Choose an event and a scheduled date before recording attendance. This tour never creates a visitor or saves attendance.",
  },
  {
    target: ".event-checkin-tour-event",
    title: "Choose the event",
    description:
      "Confirm the event title. Changing gathering or date asks you to discard any unsaved attendance selections or headcount.",
  },
  {
    target: ".event-checkin-tour-date",
    title: "Confirm the occurrence date",
    description: "Attendance is saved against this scheduled occurrence.",
  },
  {
    target: ".event-checkin-tour-workspace [aria-label='Attendance method']",
    title: "Switch attendance method",
    description:
      "Use the compact People / Headcount switch inside the roster header. It changes this panel's content and preserves drafts. The two attendance figures stay separate.",
  },
  {
    target: ".event-checkin-tour-summary",
    title: "Attendance details",
    description:
      "The side panel shows named check-ins, saved headcount when available, registered people and confirmed arrivals for this gathering.",
  },
  {
    target: ".event-checkin-tour-tabs",
    title: "Registrants or visitors",
    description:
      "Registered people shows the event roster. Visitors searches the existing visitor register. Add new visitor opens the shared visitor form; saving their details does not check them in.",
  },
  {
    target: ".event-checkin-tour-roster",
    title: "Review the roster",
    description:
      "Use Edit attendance to unlock selection. Already recorded arrivals stay locked. Check in saves selected people, including choices hidden by search. Failed selections remain available for retry.",
  },
  {
    target: ".event-checkin-tour-save",
    title: "Save reviewed selections",
    description:
      "Select people, then Check in. Opening the list or switching methods never saves attendance.",
  },
];

type TabRoute = "roster" | "walkin";

export default function EventCheckInPage() {
  const { can, ready } = usePermissions();
  const { data: profile } = useCurrentProfile();
  const canCheckIn = ready && can("events:checkin", "create");

  const [eventId, setEventId] = React.useState("");
  const [tab, setTab] = React.useState<TabRoute>("roster");
  const [headcountDirty, setHeadcountDirty] = React.useState(false);
  const [headcountBusy, setHeadcountBusy] = React.useState(false);
  const canSeeReported = useCanViewGeneralAttendance("event");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [editable, setEditable] = React.useState(false);
  const [savingRoster, setSavingRoster] = React.useState(false);
  const [visitorCount, setVisitorCount] = React.useState<number>();
  const [visitorDirty, setVisitorDirty] = React.useState(false);
  const [visitorBusy, setVisitorBusy] = React.useState(false);

  const events = useEventPickerEvents();
  const eventList = React.useMemo(() => {
    const today = todayKey();
    const distance = (event: EventItem) => {
      const schedule = {
        recurrence: event.recurrence,
        startDate: event.startDate,
        endDate: event.endDate,
      };
      // Recurring and bounded windows that include today are the likeliest desk.
      if (
        eventOccursOn(schedule, today) &&
        (event.recurrence === "weekly" || event.endDate)
      ) {
        return 0;
      }
      const start = new Date(`${dayKey(event.startDate)}T00:00:00`).getTime();
      const now = new Date(`${today}T00:00:00`).getTime();
      return Math.abs(Math.round((start - now) / 86_400_000));
    };
    return [...(events.data?.data ?? [])].sort(
      (a, b) => distance(a) - distance(b),
    );
  }, [events.data]);
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("event") ?? params.get("eventId");
    if (requested) setEventId(requested);
  }, []);
  const activeId = eventId || eventList[0]?.eventId || "";
  const activeEvent = eventList.find((e) => e.eventId === activeId);

  const activeSchedule = React.useMemo<EventSchedule>(
    () => ({
      recurrence: activeEvent?.recurrence,
      startDate: activeEvent?.startDate ?? todayKey(),
      endDate: activeEvent?.endDate,
    }),
    [activeEvent],
  );
  const occursOn = React.useCallback(
    (date: string) => eventOccursOn(activeSchedule, date),
    [activeSchedule],
  );
  const [attendanceDate, setAttendanceDate] = React.useState(() => todayKey());
  const datedEvent = React.useRef("");

  React.useEffect(() => {
    if (!activeEvent || datedEvent.current === activeEvent.eventId) return;
    datedEvent.current = activeEvent.eventId;
    setAttendanceDate(defaultEventDate(activeSchedule));
  }, [activeEvent, activeSchedule]);

  const registrations = useEventRegistrations(activeId);
  const attendance = useEventAttendance(activeId);
  const bulkCheckIn = useBulkCheckIn(activeId);

  const attendanceForDay = React.useMemo(
    () =>
      (attendance.data ?? []).filter(
        (record) => dayKey(record.checkInAt) === attendanceDate,
      ),
    [attendance.data, attendanceDate],
  );

  React.useEffect(() => {
    setSelected(new Set());
    setEditable(false);
  }, [activeId, attendanceDate]);

  const rows = React.useMemo(() => {
    const list = registrations.data ?? [];
    const q = query.trim().toLowerCase();
    return q
      ? list.filter(
          (r) =>
            (r.memberName ?? r.memberId).toLowerCase().includes(q) ||
            (r.ticketCode ?? "").toLowerCase().includes(q),
        )
      : list;
  }, [registrations.data, query]);

  const attendedCount = attendanceForDay.length;
  const registeredCount = registrations.data?.length ?? 0;

  const checkedInVisitorIds = new Set(
    attendanceForDay
      .map((record) => record.visitorId)
      .filter((id): id is string => !!id),
  );
  const checkedInMemberIds = new Set(
    attendanceForDay
      .filter((record) => !record.visitorId && !record.visitorName)
      .map((record) => record.memberId),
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
      !activeEvent ||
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
      const ids = [...selected];
      for (let start = 0; start < ids.length; start += 200) {
        const batch = ids.slice(start, start + 200);
        const result = await bulkCheckIn.mutateAsync({
          memberIds: batch,
          attendanceDate,
        });
        recorded += result.checkedIn;
        skipped += result.skipped ?? 0;
        setSelected(
          (previous) =>
            new Set([...previous].filter((id) => !batch.includes(id))),
        );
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
    savingRoster || headcountBusy || bulkCheckIn.isPending || visitorBusy;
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
        title="Check-in is a staff task"
        description="Your role can view events but not check people in."
        action={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full border-line text-sm"
          >
            <Link href="/gatherings/events">Back to events</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        className="event-checkin-tour-heading"
        eyebrow="Gatherings · Events"
        title="Event attendance"
        description="Choose your gathering, then how you want to record attendance."
        actions={
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CheckInDatePicker
              className="event-checkin-tour-date"
              value={attendanceDate}
              onChange={(date) => changeContext(() => setAttendanceDate(date))}
              occursOn={occursOn}
              label="Event date"
              disabled={!activeEvent || saving}
            />
            <EventPicker
              query={events}
              items={eventList}
              value={activeId}
              disabled={saving}
              label="Choose event"
              className="event-checkin-tour-event"
              onValueChange={(value) => changeContext(() => setEventId(value))}
            />
            <PageTour
              page="Event check-in"
              account={
                profile ? `${profile.churchId}:${profile.profileId}` : undefined
              }
              ready={
                ready &&
                events.isSuccess &&
                (!activeId ||
                  (registrations.isSuccess && attendance.isSuccess)) &&
                !saving
              }
              steps={CHECK_IN_TOUR_STEPS}
            />
          </div>
        }
      />
      {activeEvent && (
        <div className="event-checkin-tour-workspace">
          <AttendanceWorkspace
            desk
            peopleCount={tab === "walkin" ? visitorCount : rows.length}
            name={activeEvent.title}
            scope="Event"
            canSeeHeadcount={canSeeReported}
            busy={saving}
            sidebar={
              <AttendanceDeskDetails
                className="event-checkin-tour-summary"
                name={activeEvent.title}
                contextType="event"
                contextId={activeId}
                branchId={activeEvent.branchId}
                attendanceDate={attendanceDate}
                canSeeHeadcount={canSeeReported}
                namedCount={attendance.isSuccess ? attendedCount : undefined}
                namedError={attendance.isError}
                expected={registrations.isSuccess ? registeredCount : undefined}
                expectedLabel="Expected people"
              >
                <AttendanceArrivals
                  records={attendanceForDay}
                  loading={attendance.isLoading}
                  error={attendance.isError}
                  refreshing={attendance.isFetching}
                  onRefresh={() => void attendance.refetch()}
                />
              </AttendanceDeskDetails>
            }
          >
            <TabsContent
              value="individual"
              forceMount
              className="data-[state=inactive]:hidden"
            >
              <div className="event-checkin-tour-tabs flex flex-wrap items-center gap-2 p-4 sm:px-5">
                <FilterChip
                  active={tab === "roster"}
                  onClick={() => setTab("roster")}
                >
                  Registered people
                </FilterChip>
                <FilterChip
                  active={tab === "walkin"}
                  onClick={() => setTab("walkin")}
                >
                  Visitors
                </FilterChip>
              </div>
              <div hidden={tab !== "roster"}>
                <div className="px-4 pb-3 sm:px-5">
                  <SearchField
                    value={query}
                    onChange={setQuery}
                    placeholder="Search a name or ticket code…"
                    className="event-checkin-tour-search w-full sm:max-w-xs"
                  />
                </div>
                {registrations.isError ? (
                  <div role="alert" className="p-4 text-sm">
                    The roster could not be loaded.{" "}
                    <Button
                      variant="outline"
                      onClick={() => registrations.refetch()}
                    >
                      Retry roster
                    </Button>
                  </div>
                ) : registrations.isLoading ? (
                  <LoadingState
                    label="Loading roster"
                    variant="table"
                    rows={4}
                  />
                ) : (
                  <div className="event-checkin-tour-roster">
                    <AttendanceRosterTable
                      compact
                      rows={rows.map((reg) => ({
                        id: reg.memberId,
                        name: reg.memberName ?? reg.memberId,
                        detail: `${reg.tierName ? `${reg.tierName} · ` : ""}×${reg.quantity}${reg.ticketCode ? ` · ${reg.ticketCode}` : ""}`,
                        recorded: checkedInMemberIds.has(reg.memberId),
                        status: "Awaiting",
                      }))}
                      selected={selected}
                      editable={editable}
                      busy={saving}
                      onEdit={() => setEditable(true)}
                      onCancel={async () => {
                        if (
                          selected.size &&
                          !(await confirmDiscardChanges(true))
                        )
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
                  </div>
                )}
                <div className="event-checkin-tour-save">
                  <AttendanceSelectionBar
                    editable={editable}
                    count={selected.size}
                    busy={saving}
                    disabled={!activeEvent}
                    onSave={doBulk}
                    onClear={() => setSelected(new Set())}
                  />
                </div>
              </div>
              <div hidden={tab !== "walkin"}>
                <AttendanceVisitorRoster
                  contextType="event"
                  contextId={activeId}
                  branchId={activeEvent.branchId}
                  attendanceDate={attendanceDate}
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
                  <GeneralAttendancePanel
                    key={`${activeId}:${attendanceDate}`}
                    onDirtyChange={setHeadcountDirty}
                    onBusyChange={setHeadcountBusy}
                    context={{
                      type: "event",
                      id: activeId,
                      name: activeEvent.title,
                      branchId: activeEvent.branchId,
                      active: !activeEvent.archivedAt,
                    }}
                    entryMode="inline"
                    showRecords={false}
                    attendanceDate={attendanceDate}
                    occursOn={occursOn}
                  />
                </div>
              </TabsContent>
            )}
          </AttendanceWorkspace>
        </div>
      )}
    </div>
  );
}

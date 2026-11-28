"use client";

import { useListFilterState } from "@/hooks/use-list-filter-state";


import { formatRecordDate } from "@/lib/record-date";
import { formatStatusLabel } from "@/lib/status-label";


import { ListToolbar } from "@/components/shared/list-toolbar";

import {
EmptyState,
ListPaginationFooter,
PersonAvatar,
SearchField,
SortDirectionToggle,
} from "@/components/paper/primitives";
import { SectionCard } from "@/components/paper/section";
import { Tag } from "@/components/paper/stat";
import { ExportDropdown } from "@/components/shared/export-dropdown";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
Select,
SelectContent,
SelectItem,
SelectTrigger,
SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { CellGroupAttendanceRecord } from "@/hooks/use-admin";
import { usePermissions } from "@/hooks/use-permissions";
import {
meetingAttendanceRows,
type AttendanceSort,
} from "@/lib/meeting-attendance-register";
import { ArrowUpDown,CalendarDays,TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo,type ReactNode } from "react";

export function MeetingAttendanceTable({
  records,
  loading,
  error,
  date,
  onDateChange,
  title,
  action,
  onRetry,
}: {
  records: CellGroupAttendanceRecord[];
  loading?: boolean;
  error?: boolean;
  date: string;
  onDateChange: (date: string) => void;
  title: string;
  action?: ReactNode;
  onRetry?: () => void;
}) {
  const [search, setSearch] = useListFilterState("meetings:search", "");
  const [status, setStatus] = useListFilterState("meetings:status", "all");
  const [page, setPage] = useListFilterState("meetings:page", 1);
  const [perPage, setPerPage] = useListFilterState("meetings:perPage", 15);
  const { canAny } = usePermissions();
  const [type, setType] = useListFilterState("meetings:type", "all");
  const [sort, setSort] = useListFilterState<AttendanceSort>("sort", "date");
  const [ascending, setAscending] = useListFilterState("ascending", false);
  const rows = useMemo(
    () =>
      meetingAttendanceRows(records, { search, status, type, sort, ascending }),
    [records, search, status, type, sort, ascending],
  );
  const effectivePage = Math.min(
    page,
    Math.max(1, Math.ceil(rows.length / perPage)),
  );
  const paged = rows.slice(
    (effectivePage - 1) * perPage,
    effectivePage * perPage,
  );
  const tableId = title.toLowerCase().replaceAll(/\W+/g, "-");
  return (
    <SectionCard
      className="bg-card!"
      eyebrow="Meeting records"
      title={title}
      bodyClassName="p-0"
      actions={
        <>
          <ExportDropdown
            tableId={tableId}
            columns={[
              { key: "attendee", label: "Attendee" },
              { key: "type", label: "Type" },
              { key: "date", label: "Meeting date" },
              { key: "status", label: "Status" },
              { key: "notes", label: "Notes" },
            ]}
            data={rows}
            title={title}
            filename="meeting-attendance"
            disabled={loading || error}
          />
          {action}
        </>
      }
    >
      <div className="space-y-3 p-4">
        <ListToolbar
 search={<SearchField
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search attendee or notes…"
            className="w-full max-w-xs"
          />}
 controls={<>
<SortDirectionToggle
              ascending={ascending}
              onToggle={() => {
                setAscending((value) => !value);
                setPage(1);
              }}
            />
</>}
>
<Select
              value={type}
              onValueChange={(value) => {
                setType(value);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label={`${title} attendee type`}
                className="h-9 w-44 rounded-full border-line bg-card text-sm shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All attendees</SelectItem>
                <SelectItem value="Member">Members</SelectItem>
                <SelectItem value="Visitor">Visitors</SelectItem>
              </SelectContent>
            </Select>
<Select
              value={status}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label={`${title} status`}
                className="h-9 w-44 rounded-full border-line bg-card text-sm shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {["present", "late", "absent", "excused"].map((value) => (
                  <SelectItem key={value} value={value}>
                    {formatStatusLabel(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
<Select
              value={sort}
              onValueChange={(value) => {
                setSort(value as AttendanceSort);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label={`Sort ${title.toLowerCase()}`}
                data-prefix-icon="none"
                className="h-9 w-44 rounded-full border-line bg-card text-sm shadow-none"
              >
                <ArrowUpDown className="size-3" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Meeting date</SelectItem>
                <SelectItem value="attendee">Attendee name</SelectItem>
                <SelectItem value="type">Attendee type</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
</ListToolbar>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-ink-faint">
            Meeting date
            <Input
              picker="popover"
              aria-label={`${title} meeting date`}
              type="date"
              value={date}
              onChange={(event) => {
                onDateChange(event.target.value);
                setPage(1);
              }}
              className="h-8 w-[155px] rounded-full border-line bg-card px-3 text-sm shadow-none"
            />
          </label>
          {(date || search || status !== "all" || type !== "all") && (
            <Button
              variant="link"
              className="h-8 text-sm text-ink-soft"
              onClick={() => {
                onDateChange("");
                setSearch("");
                setStatus("all");
                setType("all");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>
      {error ? (
        <EmptyState
          icon={<TriangleAlert />}
          className="m-4 bg-card"
          title="Attendance records could not be loaded"
          description="Try loading the attendance records again."
          action={
            onRetry && (
              <Button variant="outline" onClick={onRetry}>
                Retry
              </Button>
            )
          }
        />
      ) : loading ? (
        <div className="space-y-2 p-5">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      ) : !rows.length ? (
        <EmptyState
          icon={<CalendarDays />}
          className="m-4 bg-card"
          title={
            records.length
              ? "No attendance records match"
              : date
                ? "No attendance for this meeting"
                : "No meeting attendance yet"
          }
          description={
            records.length || date
              ? "Choose another meeting date or clear the filters to see more records."
              : "Recorded member and visitor attendance will appear here after your first meeting."
          }
          action={
            date || search || status !== "all" || type !== "all" ? (
              <Button
                variant="outline"
                className="h-8 rounded-full text-sm"
                onClick={() => {
                  onDateChange("");
                  setSearch("");
                  setStatus("all");
                  setType("all");
                  setPage(1);
                }}
              >
                Clear attendance filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <RegisterListAdapter embedded
            label={title}
            tableId={tableId}
            records={paged}
            recordKey="id"
            recordType="meetingAttendance"
            className="paper-card rounded-2xl bg-card! min-w-[680px]"
          >
            <div className="rule-label grid grid-cols-[1.5fr_0.7fr_1fr_0.8fr_1.2fr] items-center gap-3 border-y border-line px-5 py-3">
              <span>Attendee</span>
              <span>Type</span>
              <span>Meeting date</span>
              <span>Status</span>
              <span>Notes</span>
            </div>
            {paged.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[1.5fr_0.7fr_1fr_0.8fr_1.2fr] items-center gap-3 border-b border-line/70 px-5 py-3 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PersonAvatar name={row.attendee} size="xs" />
                  {row.memberId &&
                  canAny("members:all:read", "members:own:read") ? (
                    <Link
                      data-row-open="true"
                      href={`/people/members/${row.memberId}`}
                      className="truncate font-medium hover:text-brand"
                    >
                      {row.attendee}
                    </Link>
                  ) : row.visitorId && canAny("visitors:list:read") ? (
                    <Link
                      data-row-open="true"
                      href={`/people/visitors/${row.visitorId}`}
                      className="truncate font-medium hover:text-brand"
                    >
                      {row.attendee}
                    </Link>
                  ) : (
                    <span className="truncate font-medium">{row.attendee}</span>
                  )}
                </div>
                <span>
                  <Tag tone={row.memberId ? "moss" : "gold"}>{row.type}</Tag>
                </span>
                <span className="text-ink-soft">{formatRecordDate(row.date)}</span>
                <span>
                  <Tag
                    tone={
                      row.status === "present"
                        ? "moss"
                        : row.status === "absent"
                          ? "rose"
                          : "neutral"
                    }
                  >
                    {formatStatusLabel(row.status)}
                  </Tag>
                </span>
                <span className="truncate text-ink-faint">
                  {row.notes || "Not available"}
                </span>
              </div>
            ))}
          </RegisterListAdapter>
          <ListPaginationFooter
            page={effectivePage}
            perPage={perPage}
            total={rows.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            itemName="attendance records"
          />
        </>
      )}
    </SectionCard>
  );
}

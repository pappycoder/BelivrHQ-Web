"use client";

import { LoadingState } from "@/components/shared/loading-state";
import { PersonAvatar } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { attendanceIdentity } from "@/lib/attendance-identity";
import type { AttendanceRecord } from "@/hooks/use-attendance";

export function AttendanceArrivals({
  records,
  loading,
  error,
  onRefresh,
  refreshing,
}: {
  records: Pick<
    AttendanceRecord,
    | "attendanceId"
    | "memberId"
    | "memberName"
    | "visitorId"
    | "visitorName"
    | "createdAt"
  >[];
  loading?: boolean;
  error?: boolean;
  refreshing?: boolean;
  onRefresh: () => void;
}) {
  return (
    <div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Arrivals could not be loaded. Refresh to try again.
        </p>
      ) : loading ? (
        <LoadingState label="Loading arrivals" variant="table" rows={2} />
      ) : !records.length ? (
        <p className="text-sm text-ink-muted">
          No check-ins recorded for this date yet.
        </p>
      ) : (
        records.slice(0, 8).map((record) => {
          const identity = attendanceIdentity(record);
          return (
            <div
              key={record.attendanceId}
              className="mb-4 flex min-w-0 items-start gap-2.5"
            >
              <PersonAvatar name={identity.name} size="xs" />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">
                  {identity.name}
                </p>
                <p className="mt-0.5 text-xs text-ink-faint">
                  {identity.type === "visitor"
                    ? "Visitor"
                    : identity.type === "member"
                      ? "Member"
                      : "Attendee"}{" "}
                  ·{" "}
                  Recorded{" "}
                  <time dateTime={record.createdAt}>
                    {new Date(record.createdAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </p>
              </div>
            </div>
          );
        })
      )}
      <Button
        variant="ghost"
        size="sm"
        className="mt-2"
        disabled={refreshing}
        onClick={onRefresh}
      >
        Refresh arrivals
      </Button>
    </div>
  );
}

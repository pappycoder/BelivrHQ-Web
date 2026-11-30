"use client";

import { useCurrentProfile } from "@/hooks/use-profile";
import type { ReactNode } from "react";
import { format } from "date-fns";
import { useGeneralAttendance } from "@/hooks/use-attendance";
import styles from "./attendance-workspace.module.css";

export function AttendanceDeskDetails({
  name,
  contextType,
  contextId,
  branchId,
  attendanceDate,
  namedCount,
  namedError,
  expected,
  expectedLabel,
  canSeeHeadcount,
  children,
  className = "",
}: {
  name: string;
  contextType: "service" | "event" | "department" | "cell_group";
  contextId: string;
  branchId?: string;
  attendanceDate: string;
  namedCount?: number;
  namedError?: boolean;
  expected?: number;
  expectedLabel: string;
  canSeeHeadcount: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { data: profile } = useCurrentProfile();
  const headcountBranch =
    branchId ?? (!profile?.isAdminHq ? profile?.branchId : undefined);
  const sharedHeadcount = !!profile?.isAdminHq && !branchId;
  const headcount = useGeneralAttendance(
    {
      contextType,
      contextId,
      ...(contextType === "service" ? { serviceId: contextId } : {}),
      branchId: headcountBranch,
      startDate: attendanceDate,
      endDate: attendanceDate,
      limit: 2,
    },
    canSeeHeadcount && !!contextId && !sharedHeadcount,
  );
  const saved = headcount.data?.data?.find(
    (record) => record.attendanceDate === attendanceDate,
  );
  const group = contextType === "department" || contextType === "cell_group";
  const date = new Date(`${attendanceDate}T12:00:00`);
  return (
    <aside
      aria-label="Attendance details"
      className={`paper-card ${styles.details} ${className}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-faint">
        {group ? "This meeting" : "This occurrence"}
      </p>
      <h2 className="mt-1 mb-3 font-display text-lg font-semibold">
        Attendance details
      </h2>
      <p className="break-words text-sm font-medium">{name}</p>
      <p className="mt-1 text-sm text-ink-muted">
        {Number.isNaN(date.getTime())
          ? attendanceDate
          : format(date, "d MMM yyyy")}
      </p>
      <dl>
        <div className={styles.metric}>
          <dt>{group ? "Named attendance" : "Named check-ins"}</dt>
          <dd>{namedError ? "Unavailable" : (namedCount ?? "—")}</dd>
          <p>People recorded by name</p>
        </div>
        {canSeeHeadcount && (
          <div className={styles.metric}>
            <dt>Reported headcount</dt>
            <dd>{saved?.total ?? "—"}</dd>
            <p>
              {sharedHeadcount
                ? "Recorded separately by branch"
                : headcount.isError
                  ? "Could not load headcount"
                  : headcount.fetchStatus === "idle" && !headcount.isSuccess
                    ? "Saved totals require attendance read access"
                    : !headcount.isSuccess
                      ? "Checking saved headcount"
                      : saved
                        ? "Saved for this occurrence"
                        : "Not recorded yet"}
            </p>
          </div>
        )}
        <div className={styles.metric}>
          <dt>{expectedLabel}</dt>
          <dd>{expected ?? "—"}</dd>
          <p>
            {contextType === "event"
              ? "Registered people"
              : "In the member roster"}
          </p>
        </div>
      </dl>
      <section className={styles.arrivals}>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-faint">
          {group ? "This meeting" : "Arrivals"}
        </p>
        <h3 className="font-display font-semibold">{group ? "Recorded people" : "Confirmed arrivals"}</h3>
        {children}
      </section>
      <p className={styles.note}>
        Showing people checked in for <strong>{name}</strong> on{" "}
        {format(date, "d MMM yyyy")}.
      </p>
      <p className={styles.note}>
        Named check-ins and reported headcounts are recorded independently. They
        are never added together.
      </p>
    </aside>
  );
}

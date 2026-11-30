import type { AttendanceRecord } from "@/hooks/use-attendance";

/** Preserve the identity recorded at check-in, including visitor-origin mixed records. */
export function attendanceIdentity(record: Pick<AttendanceRecord, "memberId" | "memberName" | "visitorId" | "visitorName">) {
  if (record.visitorId || record.visitorName?.trim()) return { type: "visitor", name: record.visitorName?.trim() || "Visitor" } as const;
  if (record.memberId) return { type: "member", name: record.memberName?.trim() || "Member" } as const;
  return { type: "unknown", name: "Unlinked attendee" } as const;
}

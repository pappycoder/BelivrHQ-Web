import { describe, it, expect } from "vitest";
import { attendanceIdentity } from "./attendance-identity";
describe("attendance identity", () => {
  it("preserves visitor origin even if a member link is also present", () => {
    expect(attendanceIdentity({ visitorId: "visitor", visitorName: "QA Visitor", memberId: "linked-member", memberName: "Member name" })).toEqual({ type: "visitor", name: "QA Visitor" });
  });
  it("handles named walk-ins, linked visitors, members and missing identities", () => {
    expect(attendanceIdentity({ visitorName: " Walk-in " }).type).toBe("visitor");
    expect(attendanceIdentity({ visitorId: "visitor" })).toEqual({ type: "visitor", name: "Visitor" });
    expect(attendanceIdentity({ memberId: "member", memberName: "Ada" })).toEqual({ type: "member", name: "Ada" });
    expect(attendanceIdentity({ visitorName: " " }).type).toBe("unknown");
  });
});

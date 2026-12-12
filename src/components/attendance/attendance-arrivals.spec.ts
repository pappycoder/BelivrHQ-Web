import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AttendanceArrivals } from "./attendance-arrivals";

describe("attendance arrival recording time", () => {
  it("shows when a backdated entry was recorded instead of the roster's midnight", () => {
    const record = {
      attendanceId: "attendance-amina",
      memberId: "member-amina",
      memberName: "Amina Bakare",
      checkInAt: "2026-12-05T00:00:00.000Z",
      createdAt: "2026-12-12T18:27:34.456Z",
    };
    const html = renderToStaticMarkup(
      createElement(AttendanceArrivals, { records: [record], onRefresh: () => {} }),
    );
    expect(html).toContain(`dateTime="${record.createdAt}"`);
    expect(html).not.toContain(`dateTime="${record.checkInAt}"`);
    expect(html).toContain("Recorded");
    expect(html).toContain("12 Dec 2026");
    expect(html).not.toContain("5 Dec 2026");
  });
});

import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { selectExportColumns, type TableColumn } from "@/contexts/table-columns-context";
import { exportCSV, type ExportColumn } from "@/lib/export-utils";
import { GroupMemberRoster } from "./group-member-roster";

const captured = vi.hoisted(() => ({
  columns: [] as TableColumn[],
  exportColumns: [] as ExportColumn[],
  data: [] as Record<string, unknown>[],
}));
vi.mock("@/hooks/use-permissions", () => ({ usePermissions: () => ({ canAny: () => true }) }));
vi.mock("@/components/paper/section", () => ({
  SectionCard: ({ actions, children }: { actions: ReactNode; children: ReactNode }) => createElement("section", null, actions, children),
}));
vi.mock("@/components/shared/unified-register-table", () => ({
  UnifiedRegisterTable: ({ columns }: { columns: TableColumn[] }) => { captured.columns = columns; return null; },
}));
vi.mock("@/components/shared/export-dropdown", () => ({
  ExportDropdown: ({ columns, data }: { columns: ExportColumn[]; data: Record<string, unknown>[] }) => {
    captured.exportColumns = columns;
    captured.data = data;
    return null;
  },
}));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("department and cell-group roster exports", () => {
  for (const tableId of ["department-members", "cell-group-members"]) {
    it(`${tableId} keeps both names in CSV while respecting hidden roster columns`, async () => {
      renderToStaticMarkup(createElement(GroupMemberRoster, {
        tableId,
        members: [{ id: "membership-a", memberId: "member-a", firstName: "Amina", lastName: "Bakare", role: "member", joinedAt: "2026-12-13T07:00:00.000Z" }],
      }));
      const role = captured.columns.find(column => column.label === "Role")!;
      expect(selectExportColumns(captured.exportColumns, captured.columns, []).map(column => column.key))
        .toEqual(["firstName", "lastName", "role", "joinedAt"]);
      const selected = selectExportColumns(captured.exportColumns, captured.columns, [role.id]);
      expect(selected.map(column => column.key)).toEqual(["firstName", "lastName", "joinedAt"]);
      let blob: Blob | undefined;
      vi.spyOn(URL, "createObjectURL").mockImplementation(value => { blob = value as Blob; return "blob:roster"; });
      vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
      vi.stubGlobal("document", { createElement: () => ({ click() {} }) });
      exportCSV(captured.data, selected, "group-members", { churchName: "Cedarbrook Community Church" });
      const csv = await blob!.text();
      expect(csv.split("\n")[0]).toBe("First name,Last name,Joined,Church,Exported with");
      expect(csv.split("\n")[1]).toBe("Amina,Bakare,2026-12-13T07:00:00.000Z,Cedarbrook Community Church,BelivrHQ");
    });
  }
});

import { createElement,type ReactElement,type ReactNode } from "react";
import { describe,expect,it } from "vitest";
import { RegisterListAdapter } from "./register-list-adapter";
import type { UnifiedRegisterTableProps } from "./unified-register-table";

type Row = { id: string; cells: ReactNode[] };
function schema(children: ReactNode) {
  return (RegisterListAdapter({ tableId: "test", children }) as ReactElement<UnifiedRegisterTableProps<Row>>).props;
}
const layout = "grid-cols-[1fr_auto]";
const header = () => createElement("div", { className: `rule-label grid ${layout}` }, createElement("span", null, "Member"), createElement("span", null, "Manage"));
describe("grid schema migration adapter", () => {
  it("preserves opaque keys through nested wrappers and pins identity/actions", () => {
    const result = schema([header(), createElement("div", { key: "member:opaque$id=1" }, createElement("div", { className: `grid ${layout}` }, "Ada", "Open"))]);
    expect(result.records).toHaveLength(1);
    expect(result.recordId(result.records[0])).toBe("member:opaque$id=1");
    expect(result.columns.map(column => column.fixed)).toEqual(["left", "right"]);
    expect(result.columns[0].cell(result.records[0])).toBe("Ada");
  });
  it("keeps authored empty guidance in the standard empty state", () => {
    const guidance = createElement("p", null, "No pending registrations.");
    const result = schema([header(), guidance]);
    expect(result.records).toEqual([]);
    expect(result.empty).toBeDefined();
  });
});

it("keeps saved column IDs when the giving identity is moved ahead of Date", () => {
  const result = (RegisterListAdapter({ tableId: "giving-test", primaryColumn: "Giving source", columnIds: ["column-1", "column-0", "column-2"], children: [
    createElement("div", { className: "rule-label grid grid-cols-[1fr_1fr_auto]" }, "Giving source", "Date", "Actions"),
    createElement("div", { key: "gift", className: "grid grid-cols-[1fr_1fr_auto]" }, "Ada", "30 Nov", "Open"),
  ] }) as ReactElement<UnifiedRegisterTableProps<Row>>).props;
  expect(result.columns.map(column => column.id)).toEqual(["column-1", "column-0", "column-2"]);
  expect(result.columns.map(column => column.fixed)).toEqual(["left", undefined, "right"]);
});

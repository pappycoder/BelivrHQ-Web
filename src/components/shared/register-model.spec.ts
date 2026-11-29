import { describe,expect,it } from "vitest";
import { pruneRegisterSelection,registerPage,registerRows } from "./register-model";

const records = [
  { id: "a", name: "Ada", score: 9, branch: "north" },
  { id: "b", name: "Ben", score: 12, branch: "south" },
  { id: "c", name: "Chidi", score: 0, branch: "north" },
];
const columns = [{ id: "name", value: (row: typeof records[number]) => row.name }, { id: "score", value: (row: typeof records[number]) => row.score }];
const filters = [{ id: "branch", label: "Branch", options: [], matches: (row: typeof records[number], value: string) => row.branch === value }];
describe("register client pipeline", () => {
  it("applies case-insensitive search and domain filters together without mutating data", () => {
    const before = records.slice();
    expect(registerRows(records, columns, filters, { search: "  AD  ", filters: { branch: "north" } }).map(row => row.id)).toEqual(["a"]);
    expect(registerRows(records, columns, filters, { search: "Ben", filters: { branch: "north" } })).toEqual([]);
    expect(records).toEqual(before);
  });
  it("sorts numeric zero and multi-digit values numerically", () => {
    expect(registerRows(records, columns, [], { search: "", filters: {}, sort: { field: "score", direction: "asc" } }).map(row => row.score)).toEqual([0, 9, 12]);
    expect(registerRows(records, columns, [], { search: "", filters: {}, sort: { field: "score", direction: "desc" } }).map(row => row.score)).toEqual([12, 9, 0]);
  });
  it("retains only selected records still in the current page/result", () => {
    expect(pruneRegisterSelection(["a", "b", "deleted"], ["b", "c"])).toEqual(["b"]);
    expect(pruneRegisterSelection(["a"], [])).toEqual([]);
  });
  it("clamps stale pages and rejects invalid sizes and counts", () => {
    expect(registerPage(9, 10, 22)).toEqual({ page: 3, pageSize: 10, totalCount: 22, pages: 3 });
    expect(registerPage(-4, 0, 0)).toEqual({ page: 1, pageSize: 1, totalCount: 0, pages: 1 });
    expect(registerPage(NaN, Infinity, -3)).toEqual({ page: 1, pageSize: 15, totalCount: 0, pages: 1 });
  });
});

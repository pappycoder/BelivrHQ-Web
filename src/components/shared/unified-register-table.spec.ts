import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe,expect,it,vi } from "vitest";
import { UnifiedRegisterTable,type UnifiedRegisterTableProps } from "./unified-register-table";
vi.mock("@/hooks/use-profile", () => ({ useCurrentProfile: () => ({ data: undefined }) }));
vi.mock("./register-table-toolbar", () => ({ RegisterTableToolbar: () => null }));
vi.mock("./bulk-manage", () => ({ BulkManage: () => null }));
vi.mock("./visible-data-export", () => ({ VisibleDataExport: () => null }));
vi.mock("./list-toolbar", () => ({ ListToolbar: () => null }));
const rows = [{ id: "a", name: "Ada" }, { id: "b", name: "Ben" }, { id: "c", name: "Chidi" }];
type Row = typeof rows[number];
const props: UnifiedRegisterTableProps<Row> = { tableId: "example", records: rows, recordId: row => row.id, columns: [{ id: "name", label: "Name", fixed: "left", cell: row => row.name, value: row => row.name }] };
const render = (overrides: Partial<UnifiedRegisterTableProps<Row>> = {}) => renderToStaticMarkup(createElement(UnifiedRegisterTable<Row>, { ...props, ...overrides }));
describe("unified register renderer", () => {
  it("slices client results once and keeps the scroll region keyboard reachable", () => {
    const html = render({ pagination: { mode: "client", page: 2, pageSize: 1, onPageChange: vi.fn() } });
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('scope="col"');
    expect(html).toContain('data-register-pin="identity"');
    expect(html).toContain("Ben");
    expect(html).not.toContain("Ada");
    expect(html).not.toContain("Chidi");
    expect(html).toContain("2–2");
  });
  it("never searches, sorts or slices an already paginated server response", () => {
    const html = render({ records: [rows[1]], query: { search: "Ada", filters: {}, sort: { field: "name", direction: "desc" } }, pagination: { mode: "server", page: 2, pageSize: 1, totalCount: 20, onPageChange: vi.fn() } });
    expect(html).toContain("Ben");
    expect(html).toContain("20");
    expect(html).not.toContain("No results");
  });
  it("distinguishes module empty, no results, loading and failed states", () => {
    expect(render({ records: [] })).toContain('data-register-state="empty"');
    expect(render({ query: { search: "missing", filters: {} } })).toContain('data-register-state="no-results"');
    const loading = render({ loading: true });
    expect(loading).toContain('aria-busy="true"');
    expect(loading).not.toContain("Ada");
    const error = render({ error: "Could not load records", onRetry: vi.fn() });
    expect(error).toContain('role="alert"');
    expect(error).toContain("Retry");
    expect(error).not.toContain("Ada");
  });
  it("uses header alignment for cells even when legacy cell styles disagree", () => {
    const html = render({ columns: [{ ...props.columns[0], headerProps: { style: { textAlign: "right" } }, cellProps: () => ({ style: { textAlign: "left" } }) }] });
    expect(html).toContain('data-register-align="right"');
    expect(html).toContain('text-align:right');
    expect(html).not.toContain('text-align:left');
  });
  it("treats module minimum width as a floor rather than compressing configured columns", () => {
    const html = render({ minWidth: 100, columns: [{ ...props.columns[0], width: 300 }] });
    expect(html).toContain("min-width:344px");
    expect(html).not.toContain("min-width:100px");
  });
  it("keeps module-owned action menus mounted for bulk registration", () => {
    const DomainActions = (props: { "data-register-action-menu": boolean }) => createElement("button", { "aria-label": "Row actions", "data-own-menu": props["data-register-action-menu"] }, "Domain actions");
    const html = render({ columns: [{ id: "actions", label: "Actions", fixed: "right", cell: () => createElement(DomainActions, { "data-register-action-menu": true }) }] });
    expect(html).toContain("Domain actions");
  });
  it("keeps workflow checkboxes independent of browse selection", () => {
    const html = render({ selectable: false });
    expect(html).not.toContain('role="checkbox"');
    expect(html).toContain("Ada");
  });
});

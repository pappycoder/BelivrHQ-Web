/** Data operations are explicit: server records are never filtered, sorted or sliced twice. */
export type RegisterSort = { field: string; direction: "asc" | "desc" };
export type RegisterFilters = Record<string, string>;
export interface RegisterQuery {
  search: string;
  filters: RegisterFilters;
  sort?: RegisterSort;
}
export interface RegisterAccessor<T> {
  id: string;
  value?: (record: T) => unknown;
}
export interface RegisterFilter<T> {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
  matches?: (record: T, value: string) => boolean;
}
export function pruneRegisterSelection(selected: readonly string[], visible: readonly string[]): string[] {
  const ids = new Set(visible);
  return selected.filter(id => ids.has(id));
}
export function registerPage(page: number, pageSize: number, totalCount: number) {
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 15;
  const total = Number.isFinite(totalCount) ? Math.max(0, totalCount) : 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Number.isFinite(page) ? Math.min(pages, Math.max(1, Math.floor(page))) : 1;
  return { page: current, pageSize: size, totalCount: total, pages };
}
export function registerRows<T>(records: readonly T[], columns: readonly RegisterAccessor<T>[], filters: readonly RegisterFilter<T>[], query: RegisterQuery): T[] {
  const search = query.search.trim().toLocaleLowerCase();
  const result = records.filter(record =>
    (!search || columns.some(column => String(column.value?.(record) ?? "").toLocaleLowerCase().includes(search))) &&
    filters.every(filter => !query.filters[filter.id] || (filter.matches ? filter.matches(record, query.filters[filter.id]) : String(columns.find(column => column.id === filter.id)?.value?.(record) ?? "") === query.filters[filter.id])),
  );
  const sort = query.sort;
  const accessor = columns.find(column => column.id === sort?.field)?.value;
  if (sort && accessor) result.sort((left, right) => {
    const a = accessor(left), b = accessor(right);
    const order = a == null ? (b == null ? 0 : 1) : b == null ? -1 :
      typeof a === "number" && typeof b === "number" ? a - b :
      a instanceof Date && b instanceof Date ? a.getTime() - b.getTime() :
      String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
    return order * (sort.direction === "asc" ? 1 : -1);
  });
  return result;
}

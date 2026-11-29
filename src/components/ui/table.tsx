"use client";

import { UnifiedRegisterTable,type RegisterColumn } from "@/components/shared/unified-register-table";
import { inferRecordType,recordFieldColumns,recordFieldText,recordFieldValue,recordLookup,tableRecordKey } from "@/lib/record-fields";
import { cn } from "@/lib/utils";
import * as React from "react";

type HeadProps = React.ComponentProps<"th"> & { valueType?: "text" | "number" | "currency"; exportKeys?: string[]; columnLabel?: string; hideable?: boolean };
function flatten(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap(node => React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment ? flatten(node.props.children) : [node]);
}
function text(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  return React.isValidElement<{ children?: React.ReactNode }>(node) ? flatten(node.props.children).map(text).join(" ").trim() : "";
}
/** Native JSX adapter: schemas retain cell handlers while the shared core owns all behavior. */
function Table({ children, className, tableId, selectable, exportable, records = [], recordKey, recordType, fields, ...props }: React.ComponentProps<"table"> & {
  tableId?: string; selectable?: boolean; exportable?: boolean; records?: readonly object[];
  recordKey?: string; recordType?: string; fields?: readonly { key: string; label: string }[];
}) {
  const generatedId = React.useId();
  const elements = flatten(children);
  const header = elements.find(node => React.isValidElement(node) && node.type === TableHeader);
  const body = elements.find(node => React.isValidElement(node) && node.type === TableBody);
  function find(tree: React.ReactNode, type: unknown): React.ReactElement[] {
    return flatten(tree).flatMap(node => !React.isValidElement<{ children?: React.ReactNode }>(node) ? [] : node.type === type ? [node] : find(node.props.children, type));
  }
  const heads = find(header, TableHead) as React.ReactElement<HeadProps>[];
  const rowNodes = find(body, TableRow) as React.ReactElement<React.ComponentProps<"tr">>[];
  type Row = { id: string; label: string; cells: React.ReactElement<React.ComponentProps<"td">>[]; props: React.ComponentProps<"tr"> };
  const notes = rowNodes.filter(row => flatten(row.props.children).some(node => React.isValidElement<{ colSpan?: number }>(node) && (node.props.colSpan ?? 1) > 1));
  const rows: Row[] = rowNodes.filter(row => !notes.includes(row)).map((row, index) => {
    const cells = flatten(row.props.children).filter(React.isValidElement) as Row["cells"];
    return { id: tableRecordKey(String(row.key ?? index)), label: text(cells.find(cell => text(cell))), cells, props: row.props };
  });
  const lookup = recordLookup(records, recordKey);
  const identityIndex = heads.findIndex(head => !!(head.props.columnLabel ?? text(head.props.children)) && !/^(actions?|manage|options?)$/i.test(text(head.props.children)));
  const columns: RegisterColumn<Row>[] = heads.map((head, index) => {
    const { children: heading, valueType, exportKeys, columnLabel, hideable, ...headerProps } = head.props;
    const label = columnLabel ?? text(heading);
    return { id: label ? `${label}:${heads.slice(0,index).filter(previous => (previous.props.columnLabel ?? text(previous.props.children)) === label).length}` : `selection:${index}`, label, header: heading,
      fixed: index === identityIndex ? "left" : /^(actions?|manage|options?)$/i.test(label) ? "right" : undefined,
      exportKeys, valueType: valueType ?? (/\b(amount|price|cost|balance|value)\b/i.test(label) ? "currency" : undefined), hideable: hideable ?? !!label, width: !label ? 40 : index === identityIndex ? 240 : 165,
      headerProps, cell: row => row.cells[index]?.props.children,
      cellProps: row => { const { children: content, ...cellProps } = row.cells[index]?.props ?? {}; void content; return cellProps; },
      align: ["left", "center", "right"].includes(String(head.props.style?.textAlign)) ? head.props.style?.textAlign as "left" | "center" | "right" : head.props.className?.includes("text-right") ? "right" : head.props.className?.includes("text-center") ? "center" : /^(actions?|manage|options?)$/i.test(label) ? "right" : "left",
    };
  });
  const extras = recordFieldColumns(records, { recordType: recordType ?? inferRecordType(tableId ?? ""), fields, existingLabels: columns.map(column => column.label) });
  const extraColumns: RegisterColumn<Row>[] = extras.map(column => ({ id: column.id, label: column.label, extra: true, cell: row => recordFieldText(recordFieldValue(lookup.get(row.id), JSON.parse(column.id.slice(6)))) }));
  const actionIndex = columns.findIndex(column => column.fixed === "right");
  columns.splice(actionIndex < 0 ? columns.length : actionIndex, 0, ...extraColumns);
  return <UnifiedRegisterTable tableId={tableId ?? generatedId} label={props["aria-label"] ?? "Records"} records={rows} columns={columns} recordId={row => row.id} recordLabel={row => row.label} rowProps={row => row.props} mode="server" selectable={(selectable ?? true) && Boolean(columns[0]?.label)} exportable={exportable} tableClassName={className} caption={text(elements.find(node => React.isValidElement(node) && node.type === TableCaption)) || undefined} empty={notes.length ? notes.map(row => flatten(row.props.children).map(node => React.isValidElement<{ children?: React.ReactNode }>(node) ? node.props.children : node)) : undefined} footer={elements.filter(node => React.isValidElement(node) && node.type === TableFooter)} />;
}
function TableHeader(props: React.ComponentProps<"thead">) { return <thead {...props} />; }
function TableBody(props: React.ComponentProps<"tbody">) { return <tbody {...props} />; }
function TableFooter({ children, ...props }: React.ComponentProps<"tfoot">) { return <table className="w-full text-sm"><tfoot {...props}>{children}</tfoot></table>; }
function TableRow({ recordKey, recordLabel, ...props }: React.ComponentProps<"tr"> & { recordKey?: string; recordLabel?: string }) { void recordKey; void recordLabel; return <tr {...props} />; }
function TableHead({ valueType, exportKeys, columnLabel, hideable, className, ...props }: HeadProps) { void valueType; void exportKeys; void columnLabel; void hideable; return <th className={cn("px-4 py-3 text-left", className)} {...props} />; }
function TableCell({ className, ...props }: React.ComponentProps<"td">) { return <td className={cn("px-4 py-3", className)} {...props} />; }
function TableCaption(props: React.ComponentProps<"caption">) { return <caption {...props} />; }
export { Table,TableBody,TableCaption,TableCell,TableFooter,TableHead,TableHeader,TableRow };

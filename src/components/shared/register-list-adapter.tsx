"use client";

import { ManageHeading } from "@/components/paper/primitives";
import { inferRecordType,recordFieldColumns,recordFieldText,recordFieldValue,recordLookup,tableRecordKey } from "@/lib/record-fields";
import * as React from "react";
import { splitRegisterPagination } from "./register-content";
import { UnifiedRegisterTable,type RegisterColumn } from "./unified-register-table";

interface NodeProps { children?: React.ReactNode; className?: string; style?: React.CSSProperties; onClick?: React.MouseEventHandler<HTMLElement>; }
function nodes(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap(child => React.isValidElement<NodeProps>(child) && child.type === React.Fragment ? nodes(child.props.children) : [child]);
}
export function registerNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!React.isValidElement<NodeProps>(node)) return "";
  if (node.type === ManageHeading) return "Manage";
  return nodes(node.props.children).map(registerNodeText).join(" ").trim();
}
function template(className = "") { return className.match(/(?:^|\s)(?:\w+:)?grid-cols-\[([^\]]+)\]/)?.[1]; }
/** Legacy markup is translated into a schema; all rendering and behavior belongs to the core. */
export function RegisterListAdapter({ children, className, tableId, label = "Records", records = [], recordKey, recordType, fields, primaryColumn, columnIds, columnExportKeys, pinIdentityOnMobile, embedded }: {
  children: React.ReactNode; className?: string; tableId: string; label?: string;
  records?: readonly object[]; recordKey?: string; recordType?: string;
  fields?: readonly { key: string; label: string }[]; primaryColumn?: string; columnIds?: readonly string[]; columnExportKeys?: Readonly<Record<string, string[]>>; pinIdentityOnMobile?: boolean; embedded?: boolean;
}) {
  const content = splitRegisterPagination(children);
  let header: React.ReactElement<NodeProps> | undefined;
  function find(tree: React.ReactNode) {
    for (const node of nodes(tree)) {
      if (!React.isValidElement<NodeProps>(node)) continue;
      if (node.props.className?.includes("rule-label") && template(node.props.className)) { header ??= node; return; }
      find(node.props.children);
    }
  }
  find(content.rows);
  const source = template(header?.props.className);
  const headings = nodes(header?.props.children);
  type Row = { id: string; name: string; cells: React.ReactNode[]; props: NodeProps };
  const rows: Row[] = [];
  const notes: React.ReactNode[] = [];
  function containsRows(tree: React.ReactNode): boolean {
    return nodes(tree).some(node => React.isValidElement<NodeProps>(node) && (template(node.props.className) === source || containsRows(node.props.children)));
  }
  function collect(tree: React.ReactNode, inheritedKey?: string) {
    for (const node of nodes(tree)) {
      if (!React.isValidElement<NodeProps>(node)) { if (node && String(node).trim()) notes.push(node); continue; }
      const key = node.key != null && !/^\.\d+$/.test(String(node.key)) ? tableRecordKey(String(node.key)) : inheritedKey;
      if (node === header || (node.props.className?.includes("rule-label") && template(node.props.className) === source)) continue;
      if (source && template(node.props.className) === source) {
        const cells = nodes(node.props.children);
        rows.push({ id: key ?? String(rows.length), name: registerNodeText(cells[0]), cells, props: node.props });
      } else if (containsRows(node.props.children)) collect(node.props.children, key);
      else notes.push(node);
    }
  }
  collect(content.rows);
  const lookup = recordLookup(records, recordKey);
  const identityIndex = Math.max(0, headings.findIndex(heading => registerNodeText(heading) === primaryColumn));
  const columns: RegisterColumn<Row>[] = headings.map((heading, index) => {
    const text = registerNodeText(heading) || `Column ${index + 1}`;
    const fixed = index === identityIndex ? "left" : /^(manage|actions?|options?)$/i.test(text) ? "right" : undefined;
    return { id: columnIds?.[index] ?? `column-${index}`, label: text, exportKeys: columnExportKeys?.[columnIds?.[index] ?? `column-${index}`], header: heading, cell: row => row.cells[index], fixed, width: fixed === "left" ? 230 : fixed === "right" ? 56 : /status|stage/i.test(text) ? 145 : /branch|location/i.test(text) ? 155 : /phone/i.test(text) ? 145 : /joined|date|created|updated|submitted/i.test(text) ? 130 : 165,
      align: React.isValidElement<NodeProps>(heading) && ["left", "center", "right"].includes(String(heading.props.style?.textAlign)) ? heading.props.style?.textAlign as "left" | "center" | "right" : React.isValidElement<NodeProps>(heading) && heading.props.className?.includes("text-right") ? "right" : React.isValidElement<NodeProps>(heading) && heading.props.className?.includes("text-center") ? "center" : fixed === "right" ? "right" : "left",
      headerProps: React.isValidElement<NodeProps>(heading) ? { className: heading.props.className?.split(/\s+/).filter(token => /text-(right|center|left)/.test(token)).join(" "), style: heading.props.style } : undefined,
    };
  });
  const extras = recordFieldColumns(records, { recordType: recordType ?? inferRecordType(tableId), fields, existingLabels: columns.map(column => column.label) });
  const extraColumns: RegisterColumn<Row>[] = extras.map(column => ({ id: column.id, label: column.label, extra: true, cell: row => recordFieldText(recordFieldValue(lookup.get(row.id), JSON.parse(column.id.slice(6)))), width: 180 }));
  const actionIndex = columns.findIndex(column => column.fixed === "right");
  columns.splice(actionIndex < 0 ? columns.length : actionIndex, 0, ...extraColumns);
  if (!header) return <div className={className}>{children}</div>;
  return <UnifiedRegisterTable pinIdentityOnMobile={pinIdentityOnMobile} embedded={embedded} tableId={tableId} label={label} mode="server" records={rows} columns={columns} recordId={row => row.id} recordLabel={row => row.name} rowProps={row => ({ onClick: row.props.onClick as React.MouseEventHandler<HTMLTableRowElement>, className: "group", "aria-label": row.name })} minWidth={Number(className?.match(/min-w-\[(\d+)px\]/)?.[1]) || undefined} className={className?.replace(/min-w-\[[^\]]+\]|\bdivide-\S+/g, "")} empty={notes.length ? <>{notes}</> : undefined} footer={<>{rows.length > 0 && notes}{content.pagination}</>} />;
}

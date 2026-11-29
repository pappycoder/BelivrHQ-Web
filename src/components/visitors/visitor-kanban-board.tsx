"use client";
import * as React from "react";
import Link from "next/link";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { GripVertical, Phone } from "lucide-react";
import { PersonAvatar } from "@/components/paper/primitives";
import { Tag } from "@/components/paper/stat";
import { ActionTooltip } from "@/components/ui/tooltip";
import { FOLLOW_UP_STATUSES, type FollowUpStatus, type Visitor } from "@/hooks/use-visitors";
import { useRegisterCount } from "@/components/shared/register-page-surface";
import { formatStatusLabel } from "@/lib/status-label";

/** Board columns. The terminal column merges converted + dropped, mirroring the legacy board. */
export const VISITOR_BOARD_COLUMNS: { key: string; label: string; statuses: FollowUpStatus[]; hint: string }[] = [
  { key: "new", label: "New", statuses: ["new"], hint: "Just arrived" },
  { key: "contacted", label: "Contacted", statuses: ["contacted"], hint: "We said hello" },
  { key: "scheduled", label: "Scheduled", statuses: ["follow_up_scheduled"], hint: "Time set aside" },
  { key: "interested", label: "Interested", statuses: ["interested"], hint: "A conversation happening" },
  { key: "terminal", label: "Converted / Dropped", statuses: ["converted", "dropped_off"], hint: "The road forks here" },
];

function statusForDrop(columnKey: string, current: FollowUpStatus): FollowUpStatus {
  if (columnKey === "terminal") {
    // A dropped_off card stays dropped; anything else landing here converted.
    return current === "dropped_off" ? "dropped_off" : "converted";
  }
  return VISITOR_BOARD_COLUMNS.find((c) => c.key === columnKey)!.statuses[0];
}

function daysSince(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const days = Math.max(0, Math.round((Date.now() - then) / 86_400_000));
  if (days === 0) return "today";
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}w ago`;
}

export function VisitorKanbanBoard({ visitors, canUpdate, onMove, onDraggingChange, renderActions, totalCount }: {
  totalCount?: number;
  visitors: Visitor[];
  canUpdate: boolean;
  onMove: (visitor: Visitor, next: FollowUpStatus) => void;
  onDraggingChange?: (visitor: Visitor | null) => void;
  renderActions?: (visitor: Visitor) => React.ReactNode;
}) {
  const boardRef = React.useRef<HTMLDivElement>(null);
  useRegisterCount(totalCount ?? visitors.length, 1, boardRef);
  const [dragging, setDragging] = React.useState<Visitor | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const onDragEnd = (event: DragEndEvent) => {
    setDragging(null); onDraggingChange?.(null);
    if (!canUpdate) return;
    const visitor = visitors.find(v => v.id === String(event.active.id));
    const column = VISITOR_BOARD_COLUMNS.find(c => c.key === event.over?.id);
    if (visitor && column) onMove(visitor, statusForDrop(column.key, visitor.followUpStatus));
  };
  return (
        <DndContext
          sensors={canUpdate ? sensors : []}
          collisionDetection={pointerWithin}
          onDragStart={(event: DragStartEvent) => {
            if (!canUpdate) return;
            const visitor = visitors.find((v) => v.id === String(event.active.id)) ?? null;
            setDragging(visitor); onDraggingChange?.(visitor);
          }}
          onDragEnd={onDragEnd} onDragCancel={() => { setDragging(null); onDraggingChange?.(null); }}
        >
          <div ref={boardRef} role="region" aria-label="Visitor Kanban board" tabIndex={0} className="min-w-0 overflow-x-auto pb-2">
            <div className="grid min-w-[980px] grid-cols-5 gap-3">
              {VISITOR_BOARD_COLUMNS.map((column) => (
                <BoardColumn
                  key={column.key}
                  column={column}
                  cards={visitors.filter(visitor => column.statuses.includes(visitor.followUpStatus))}
                  canUpdate={canUpdate}
                  onMove={onMove}
                  renderActions={renderActions}
                />
              ))}
            </div>
          </div>
          <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
            {dragging ? (
              <div className="rotate-[1.5deg] opacity-95">
                <CardFace visitor={dragging} dragging />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
  );
}

function BoardColumn({
  column,
  cards,
  canUpdate,
  onMove,
  renderActions,
}: {
  renderActions?: (visitor: Visitor) => React.ReactNode;
  column: (typeof VISITOR_BOARD_COLUMNS)[number];
  cards: Visitor[];
  canUpdate: boolean;
  onMove: (visitor: Visitor, next: FollowUpStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.key, disabled: !canUpdate });
  return (
    <div
      ref={setNodeRef}
      className={
        isOver
          ? "flex flex-col rounded-2xl border-2 border-brand/50 bg-brand-soft/30 p-2"
          : "flex flex-col rounded-2xl border-2 border-transparent bg-paper-deep/40 p-2"
      }
    >
      <div className={`follow-up-tour-column-${column.key} flex items-center justify-between px-2 pb-1`}>
        <p className="text-sm font-semibold">{column.label}</p>
        <span className="num rounded-full bg-card px-1.5 text-xs text-ink-faint">{cards.length}</span>
      </div>
      <p className="px-2 pb-2 text-xs uppercase tracking-wider text-ink-faint">{column.hint}</p>
      <div className="flex flex-1 flex-col gap-2">
        {cards.map((visitor) => (
          <BoardCard
            key={visitor.id}
            visitor={visitor}
            canUpdate={canUpdate}
            actions={renderActions?.(visitor)}
            onMove={(next) => onMove(visitor, next)}
          />
        ))}
        {!cards.length ? (
          <p className="rounded-xl border border-dashed border-line/70 py-6 text-center text-xs text-ink-faint">
            Nothing here
          </p>
        ) : null}
      </div>
    </div>
  );
}

function BoardCard({
  actions,
  visitor,
  canUpdate,
  onMove,
}: {
  actions?: React.ReactNode;
  visitor: Visitor;
  canUpdate: boolean;
  onMove: (next: FollowUpStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: visitor.id,
    disabled: !canUpdate,
  });

  return (
    <div
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={isDragging ? "opacity-40" : undefined}
    >
      <CardFace actions={actions} visitor={visitor} canUpdate={canUpdate} onMove={onMove} dragHandleProps={canUpdate ? { ...listeners, ...attributes } : undefined} />
    </div>
  );
}

function CardFace({
  actions,
  visitor,
  canUpdate,
  onMove,
  dragHandleProps,
  dragging,
}: {
  actions?: React.ReactNode;
  visitor: Visitor;
  canUpdate?: boolean;
  onMove?: (next: FollowUpStatus) => void;
  dragHandleProps?: Record<string, unknown>;
  dragging?: boolean;
}) {
  return (
    <div className="follow-up-tour-card paper-card group rounded-xl p-3">
      <div className="flex items-start gap-2.5">
        {dragHandleProps ? (
          <ActionTooltip label={`Drag ${visitor.firstName}`}>
            <button
              type="button"
              aria-label={`Drag ${visitor.firstName}`}
              className="mt-1 cursor-grab touch-none rounded text-ink-faint opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
              {...(dragHandleProps as object)}
            >
              <GripVertical className="size-3.5" />
            </button>
          </ActionTooltip>
        ) : (
          <span className="w-5" />
        )}
        <PersonAvatar name={`${visitor.firstName} ${visitor.lastName ?? ""}`.trim()} size="sm" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/people/visitors/${visitor.id}`}
            onPointerDown={(event) => event.stopPropagation()}
            className="block truncate text-sm font-semibold hover:text-brand"
          >
            {visitor.firstName} {visitor.lastName ?? ""}
          </Link>
          <p className="truncate text-xs text-ink-faint">
            {visitor.phone ? <Phone className="mr-1 inline size-2.5" /> : null}
            {daysSince(visitor.firstVisitDate)}
            {visitor.assignedToName ? ` · ${visitor.assignedToName.split(" ")[0]}` : " · unassigned"}
          </p>
        </div>
      </div>
      {actions ? <div className="mt-2 flex justify-end">{actions}</div> : null}
      {canUpdate && onMove ? (
        <select
          value={visitor.followUpStatus}
          onPointerDown={(event) => event.stopPropagation()}
          onChange={(event) => onMove(event.target.value as FollowUpStatus)}
          className="mt-2 w-full rounded-md border border-line bg-card px-1.5 py-1 text-xs text-ink-soft outline-none"
          aria-label={`Status for ${visitor.firstName}`}
        >
          {FOLLOW_UP_STATUSES.map((stage) => (
            <option key={stage.value} value={stage.value}>
              {stage.label}
            </option>
          ))}
        </select>
      ) : dragging ? null : (
        <Tag tone={visitor.followUpStatus === "converted" ? "moss" : "neutral"} className="mt-2">
          {VISITOR_BOARD_COLUMNS.find((c) => c.statuses.includes(visitor.followUpStatus))?.label ?? formatStatusLabel(visitor.followUpStatus)}
        </Tag>
      )}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { DetailHeading } from "@/components/paper/section";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DialogContent } from "@/components/ui/dialog";
import { useManageConfirmation, type ManageConfirmationOptions } from "@/components/shared/manage-confirmation";
import { cn } from "@/lib/utils";
import { DetailPresentationContext } from "./detail-context";

export type DetailAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  intent?: "primary" | "secondary" | "destructive";
  visible?: boolean;
  disabled?: boolean;
  pending?: boolean;
  confirmation?: ManageConfirmationOptions;
} & ({ href: string; onSelect?: never } | { href?: never; onSelect: () => unknown | Promise<unknown> });
type OptionalAction = DetailAction | false | null | undefined | "" | 0;

export function DetailPage({ children, className }: { children: ReactNode; className?: string }) {
  return <DetailPresentationContext.Provider value><div data-detail-page className={cn("detail-page", className)}>{children}</div></DetailPresentationContext.Provider>;
}

/** Nested editors/fill screens keep their existing form presentation. */
export function DetailRouteLayout({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  return segment ? children : <DetailPage>{children}</DetailPage>;
}

export function DetailActions({ primary = [], overflow = [] }: { primary?: OptionalAction[]; overflow?: OptionalAction[] }) {
  const visible = (items: OptionalAction[]) => items.filter((item): item is DetailAction => !!item && item.visible !== false);
  const allPrimary = visible(primary);
  const secondary = [...allPrimary.slice(2), ...visible(overflow)];
  const ordered = [...secondary.filter(action => action.intent !== "destructive"), ...secondary.filter(action => action.intent === "destructive")];
  const { confirm, dialog } = useManageConfirmation();
  function run(action: DetailAction) {
    if (!action.onSelect || action.disabled || action.pending) return;
    if (action.confirmation) confirm({ ...action.confirmation, title: action.confirmation.title ?? `${action.label}?`, destructive: action.confirmation.destructive ?? action.intent === "destructive", onConfirm: action.onSelect });
    else void action.onSelect();
  }
  return <>{dialog}<div data-detail-actions className="flex max-w-full flex-wrap items-center gap-2">
    {allPrimary.slice(0, 2).map(action => <Button key={action.id} asChild={!!action.href} variant={action.intent === "primary" ? "default" : "outline"} disabled={action.disabled || action.pending} onClick={action.href ? undefined : () => run(action)} className="detail-action text-sm">
      {action.href ? <Link href={action.href}>{action.icon}{action.label}</Link> : <>{action.icon}{action.pending ? "Working…" : action.label}</>}
    </Button>)}
    {!!ordered.length && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More record actions" className="detail-action shrink-0"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent data-detail-menu align="end" className="w-60 max-w-[calc(100vw-2rem)]">{ordered.map((action, index) => <span className="contents" key={action.id}>
        {action.intent === "destructive" && index > 0 && ordered[index - 1].intent !== "destructive" && <DropdownMenuSeparator />}
        <DropdownMenuItem asChild={!!action.href} disabled={action.disabled || action.pending} variant={action.intent === "destructive" ? "destructive" : "default"} onSelect={action.href ? undefined : () => run(action)} className="min-h-11">
          {action.href ? <Link href={action.href}>{action.icon}{action.label}</Link> : <>{action.icon}{action.pending ? "Working…" : action.label}</>}
        </DropdownMenuItem>
      </span>)}</DropdownMenuContent></DropdownMenu>}
  </div></>;
}

export function DetailHeader({ title, eyebrow, subtitle, avatar, badges, meta, primary, overflow, children }: {
  eyebrow?: string;
  title: ReactNode; subtitle?: ReactNode; avatar?: ReactNode; badges?: ReactNode; meta?: ReactNode;
  primary?: OptionalAction[]; overflow?: OptionalAction[]; children?: ReactNode;
}) {
  return <header data-detail-header className="detail-header">
    <div className="detail-header-main">
      <div className="detail-identity">{avatar && <div className="detail-identity-art shrink-0">{avatar}</div>}
        <div className="min-w-0 space-y-2">{eyebrow && <p className="detail-eyebrow text-xs font-medium">{eyebrow}</p>}<DetailHeading>{title}</DetailHeading>
          {subtitle && <div className="break-words text-sm text-ink-soft">{subtitle}</div>}
          {badges && <div className="detail-badges flex flex-wrap items-center gap-2">{badges}</div>}
        </div>
      </div>
      <DetailActions primary={primary} overflow={overflow} />
    </div>{meta && <div className="detail-meta flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">{meta}</div>}{children}
  </header>;
}

/** Uses the existing focus-trapped Dialog; only its presentation changes. */
export function DetailDialogContent({ className, ...props }: React.ComponentProps<typeof DialogContent>) {
  return <DetailPresentationContext.Provider value><DialogContent {...props} data-detail-dialog data-paper-root className={cn("detail-dialog", className)} /></DetailPresentationContext.Provider>;
}

/** A standalone semantic field for legacy record panels without a shared list. */
export function DetailField({label,value}:{label:string;value:ReactNode}) {
  const shown=value===false?"No":value===true?"Yes":value===null||value===undefined||value===""?<span className="text-ink-faint italic">Not provided</span>:value;
  return <dl data-detail-field><dt className="text-sm text-ink-faint">{label}</dt><dd className="text-sm font-medium text-ink">{shown}</dd></dl>;
}

export function DetailMetrics({items}:{items:{id:string;label:string;value:ReactNode;help?:string}[]}) {
  return <div data-detail-metrics aria-label="Record summary metrics" className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">{items.map(item=><div key={item.id} className="paper-card flex min-w-0 flex-col justify-between gap-2 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm text-ink-soft">{item.label}</span></div><div className="font-display text-2xl font-semibold tabular-nums">{item.value}</div>{item.help&&<p className="text-xs text-ink-faint">{item.help}</p>}</div>)}</div>;
}

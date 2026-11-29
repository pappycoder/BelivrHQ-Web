"use client";
import { useState, type ReactNode } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { SectionCard } from "@/components/paper/section";
import { DetailHeader, type DetailAction } from "@/components/details/detail-page";
import { RecordTabsList, RecordTabsTrigger } from "@/components/shared/record-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
export function GatheringWorkspace({ title, kind, date, location, description, tags, capacity, registered, actions, primaryActions, overflowActions, overview, details, children }: {
  title: string; kind: string; date: string; location?: string; description?: string; tags?: ReactNode; capacity?: number; registered?: number; actions?: ReactNode;
  primaryActions?: (DetailAction | false)[]; overflowActions?: (DetailAction | false)[]; overview?: ReactNode; details?: ReactNode; children: ReactNode;
}) {
  const [tab, setTab] = useState("overview");
  const hasAside = !!capacity || (!primaryActions && !!actions);
  const filled = capacity ? Math.min(100, Math.max(0, (registered || 0) / capacity * 100)) : 0;
  return <div className="space-y-4">
    <DetailHeader title={title} eyebrow={kind} badges={tags} meta={<><span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />{date}</span>{location && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{location}</span>}</>} primary={primaryActions} overflow={overflowActions} />
    {overview}
    <Tabs value={tab} onValueChange={setTab}>
      <RecordTabsList aria-label="Gathering workspace"><RecordTabsTrigger value="overview">Overview</RecordTabsTrigger><RecordTabsTrigger value="people">People</RecordTabsTrigger></RecordTabsList>
      <div className={hasAside ? "grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(260px,.38fr)]" : "min-w-0"}>
        <div className={hasAside ? "min-w-0 space-y-4" : "min-w-0 space-y-4"}>
          <TabsContent value="overview" className="mt-0">{details || <SectionCard title="Schedule & details" description="The gathering schedule and location.">{description && <p className="mb-5 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{description}</p>}<dl data-detail-fields><div><dt className="mb-1 text-sm text-ink-faint">When</dt><dd className="text-sm">{date}</dd></div><div><dt className="mb-1 text-sm text-ink-faint">Where</dt><dd className="text-sm">{location || "Location to be confirmed"}</dd></div></dl></SectionCard>}</TabsContent>
          <TabsContent value="people" className="mt-0">{children}</TabsContent>

        </div>
        {hasAside && <aside className="min-w-0 space-y-4 xl:sticky xl:top-24"><SectionCard title="Capacity" description="Registration and available places.">
          {!!capacity && <div data-tour-event-capacity><p className="text-sm text-ink-soft">{registered || 0} / {capacity} registered</p><div role="progressbar" aria-label="Registered capacity" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.min(capacity, Math.max(0, registered || 0))} className="my-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand" style={{ width: `${filled}%` }} /></div><p className="text-xs text-ink-faint">{Math.max(0, capacity - (registered || 0))} places remaining</p></div>}

          {!primaryActions && <div className="gathering-primary-actions">{actions}</div>}
        </SectionCard></aside>}
      </div>
    </Tabs>
  </div>;
}

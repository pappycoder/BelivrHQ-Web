"use client";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { FormActions } from "@/components/shared/form-actions";

import { CreatePreviewCard, CreatePreviewSidebar } from "@/components/shared/create-preview";
import { RequiredIndicator } from "@/components/ui/required-fields";
import { GuidedRecordForm } from "@/components/shared/guided-record-form";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, Save } from "lucide-react";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { PageHeader, SectionCard } from "@/components/paper/section";
import { EmptyState } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { usePermissions } from "@/hooks/use-permissions";
import { useCurrentProfile } from "@/hooks/use-profile";
import { useBranchesList } from "@/hooks/use-branches";
import {
  useEvent,
  useUpdateEvent,
  EVENT_CREATION_TYPES,
  type EventType,
} from "@/hooks/use-events";
import {
  EVENT_RECURRENCES,
  EVENT_RECURRENCE_LABELS,
  type EventRecurrence,
} from "@/lib/schedule-occurrence";
import { cn } from "@/lib/utils";

/**
 * Render a stored ISO timestamp inside a datetime-local control in the
 * viewer's OWN wall time. The previous `iso.slice(0,16)` showed UTC values as
 * local, so every save shifted the event by the timezone offset — which
 * `toIso` (which parses local) then persisted.
 */
const toLocal = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : format(d, "yyyy-MM-dd'T'HH:mm");
};
const toIso = (local: string) => {
  if (!local) return undefined;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

export default function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = React.use(params);
  const router = useRouter();
  const { can, ready } = usePermissions();
  const { data: profile } = useCurrentProfile();
  const isHq = !!profile?.isAdminHq;
  const canCreatePaidEvents = profile?.planFeatures?.includes("tickets") === true;
  const canUpdate = ready && can("events", "update");

  const event = useEvent(eventId);
  const updateEvent = useUpdateEvent(eventId);
  const branches = useBranchesList({ limit: 100 }, { enabled: isHq });

  const [form, setForm] = React.useState<null | {
    title: string; type: EventType; start: string; end: string;
    recurrence: EventRecurrence;
    location: string;
    description: string; capacity: string; isFree: boolean; price: string; branchId: string;
  }>(null);

  React.useEffect(() => {
    const e = event.data;
    if (e && !form) {
      setForm({
        title: e.title,
        type: e.type,
        start: toLocal(e.startDate),
        end: toLocal(e.endDate),
        recurrence: e.recurrence ?? "one_time",
        location: e.location ?? "",
        description: e.description ?? "",
        capacity: e.capacity ? String(e.capacity) : "",
        isFree: e.isFree,
        price: e.price ? String(e.price) : "",
        branchId: e.branchId ?? "",
      });
    }
  }, [event.data, form]);

  const set = (key: string, value: string | boolean) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  if (!canUpdate) {
    return (
      <EmptyState
        title="Editing events needs the events grant"
        description="Your role can view the calendar but not amend it."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/gatherings/events">Back to the calendar</Link></Button>}
      />
    );
  }

  if (event.isError && !isMissingRecordError(event.error)) {
    return <RecordQueryError title="Edit event" error={event.error} backHref="/gatherings/events" backLabel="Back to the calendar" />;
  }

  if (event.isError || (!event.isPending && !event.data)) {
    return (
      <EmptyState
        title="We couldn&apos;t open this event"
        description="It may have been deleted, or the link is old."
        action={<Button asChild variant="outline" size="sm" className="rounded-full border-line text-sm"><Link href="/gatherings/events">Back to the calendar</Link></Button>}
      />
    );
  }
  if (!form) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }


  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Even an event needs a name."); return; }
    if (!form.start) { toast.error("Every event needs a start date and time."); return; }
    // Same day-key rules the service dialog and the API enforce.
    const startDay = form.start.slice(0, 10);
    const endDay = form.end ? form.end.slice(0, 10) : "";
    if (form.recurrence === "one_time" && endDay && endDay !== startDay) {
      toast.error("A one-time event happens on a single day. Pick Date range to run across several.");
      return;
    }
    if (form.recurrence === "multi_day") {
      if (!endDay) { toast.error("A date-range event needs an end date."); return; }
      if (endDay < startDay) { toast.error("The end date must be on or after the start date."); return; }
    }
    if (form.recurrence === "weekly" && endDay && endDay < startDay) {
      toast.error("The end date must be on or after the start date.");
      return;
    }
    updateEvent.mutate(
      {
        branchId: isHq ? form.branchId : undefined,
        title: form.title.trim(),
        type: form.type === "service" ? undefined : form.type,
        startDate: toIso(form.start),
        endDate: form.end ? toIso(form.end) : null,
        recurrence: form.recurrence,
        location: form.location.trim() || undefined,
        description: form.description.trim() || undefined,
        capacity: form.capacity ? Number(form.capacity) : undefined,
        isFree: canCreatePaidEvents ? form.isFree : undefined,
        price: canCreatePaidEvents && !form.isFree && form.price ? Number(form.price) : undefined,
      },
      {
        onSuccess: () => { toast.success("Event updated."); router.push(`/gatherings/events/${eventId}`); },
        onError: (err) => toast.error(getToastErrorMessage(err, "Couldn't save the event.")),
      },
    );
  };

  return (
    <div className="space-y-6">


      <GuidedRecordForm heading={<PageHeader
        eyebrow={
          <Link href={`/gatherings/events/${eventId}`} className="flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft className="size-3" /> Gatherings · Events
          </Link>
        }
        title="Amend the plan."
        description="Change what needs changing. The calendar, the roster and the tickets all follow."
      />} onSubmit={submit}>
        <div className="min-w-0 space-y-4">
          <SectionCard eyebrow="Details" title="What is it?">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label required className="text-sm" htmlFor="edit-event-title">Title</Label>
                <Input id="edit-event-title" required value={form.title} onChange={(e) => set("title", e.target.value)} className="h-10 rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-sm">Type</Label>
                <div className="flex flex-wrap gap-1.5">
                  {form.type === "service" && <span className="rounded-full border border-line px-3 py-1.5 text-sm text-ink-muted">Service (existing record)</span>}
                  {EVENT_CREATION_TYPES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => set("type", item.value)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm transition-colors",
                        form.type === item.value ? "border-brand bg-brand text-primary-foreground" : "border-line bg-card text-ink-soft hover:border-ink/20",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-sm" htmlFor="edit-event-description">Description</Label>
                <Textarea id="edit-event-description" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} className="resize-none rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="When & where" title="On the calendar">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-sm">Repeats</Label>
                <div className="flex flex-wrap gap-1.5">
                  {EVENT_RECURRENCES.map((item) => (
                    <button
                      key={item}
                      data-recurrence-option
                      type="button"
                      onClick={() => set("recurrence", item)}
                      aria-pressed={form.recurrence === item}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm transition-colors",
                        form.recurrence === item ? "border-brand bg-brand text-primary-foreground" : "border-line bg-card text-ink-soft hover:border-ink/20",
                      )}
                    >
                      {EVENT_RECURRENCE_LABELS[item]}
                    </button>
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-ink-faint">
                  {form.recurrence === "weekly"
                    ? form.start
                      ? `Repeats every ${new Date(form.start).toLocaleDateString("en-GB", { weekday: "long" })} from the start date until the end date (or indefinitely).`
                      : "Repeats every week on the start date's weekday, until the end date or indefinitely."
                    : form.recurrence === "multi_day"
                      ? "Runs every day from the start date through the end date, inclusive. The check-in desk steps through the whole window."
                      : "Happens on the start day alone. The end time just closes that day. Check-in rejects any other date."}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label required className="text-sm" htmlFor="edit-event-start">Starts</Label>
                <Input id="edit-event-start" required picker="wheel" type="datetime-local" value={form.start} onChange={(e) => set("start", e.target.value)} className="h-10 rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-event-end" required={form.recurrence === "multi_day"} className="text-sm">
                  {form.recurrence === "one_time"
                    ? "Ends (same day)"
                    : form.recurrence === "multi_day"
                      ? "Ends"
                      : "Until (optional)"}
                </Label>
                <Input id="edit-event-end" required={form.recurrence === "multi_day"} picker="wheel" type="datetime-local" value={form.end} onChange={(e) => set("end", e.target.value)} className="h-10 rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm" htmlFor="edit-event-location">Location</Label>
                <Input id="edit-event-location" value={form.location} onChange={(e) => set("location", e.target.value)} className="h-10 rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm" htmlFor="edit-event-capacity">Capacity</Label>
                <Input id="edit-event-capacity" disabled={!canCreatePaidEvents} inputMode="numeric" value={form.capacity} onChange={(e) => set("capacity", e.target.value.replace(/[^\d]/g, ""))} className="num h-10 rounded-lg border-line bg-card text-sm shadow-none" />
              </div>
            </div>
          </SectionCard>
          <SectionCard eyebrow="Access" title="Free or ticketed">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <span className="text-sm">Free entry</span>
              <Switch disabled={!canCreatePaidEvents} checked={form.isFree} onCheckedChange={(v) => set("isFree", !!v)} />
            </label>
            {!canCreatePaidEvents && <p className="mt-3 text-sm leading-relaxed text-ink-muted">Your plan includes free events. Paid event pricing requires Network or Enterprise.</p>}
            {!form.isFree ? (
              <div className="mt-3 space-y-1.5">
                <Label className="text-sm" htmlFor="edit-event-price">Ticket price (₦)</Label>
                <Input id="edit-event-price" disabled={!canCreatePaidEvents} inputMode="numeric" value={form.price} onChange={(e) => set("price", e.target.value.replace(/[^\d]/g, ""))} className="num h-10 rounded-lg border-line bg-card text-sm shadow-none" />
                <p className="text-xs leading-relaxed text-ink-faint">Tiers per ticket type are managed on the Tiers page.</p>
              </div>
            ) : null}
          </SectionCard>

          {isHq ? (
            <SectionCard eyebrow="Home" title={<span>Branch <RequiredIndicator /></span>}>
              <select id="edit-event-branch" required value={form.branchId} onChange={(e) => set("branchId", e.target.value)} className="h-10 w-full rounded-lg border border-line bg-card px-2 text-sm outline-none" aria-label="Branch">
                <option value="">Select a branch</option>
                {(branches.data?.data ?? []).map((b) => <option key={b.branchId} value={b.branchId}>{b.name}</option>)}
              </select>
            </SectionCard>
          ) : null}

        </div>
        <CreatePreviewSidebar>
          <CreatePreviewCard editing eyebrow="Calendar preview" title={form.title || "Untitled gathering"}>
            <dl className="space-y-3 text-sm">
              <div><dt className="rule-label">Schedule</dt><dd className="mt-1">{form.start ? new Date(form.start).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "Date not set"}</dd></div>
              <div><dt className="rule-label">Location</dt><dd className="mt-1 break-words">{form.location || "Not entered yet"}</dd></div>
              <div><dt className="rule-label">Repeats</dt><dd className="mt-1">{EVENT_RECURRENCE_LABELS[form.recurrence]}</dd></div>
              <div><dt className="rule-label">Admission</dt><dd className="mt-1">{form.isFree ? "Free" : form.price ? `₦${form.price} per seat` : "Priced"}{form.capacity ? ` · capacity ${form.capacity}` : ""}</dd></div>
              <div><dt className="rule-label">Branch</dt><dd className="mt-1 break-words">{branches.data?.data?.find(branch => branch.branchId === form.branchId)?.name || profile?.branch?.name || "Select a branch"}</dd></div>
            </dl>
          </CreatePreviewCard>
          <FormActions>
          <Button asChild variant="ghost" className="w-full"><Link href={`/gatherings/events/${eventId}`}>Cancel</Link></Button>
          <Button type="submit" className="h-11 w-full gap-2 rounded-xl text-sm" disabled={updateEvent.isPending}>
            <Save className="size-4" /> {updateEvent.isPending ? "Saving…" : "Save changes"}
          </Button>
          </FormActions>
        </CreatePreviewSidebar>
      </GuidedRecordForm>
    </div>
  );
}

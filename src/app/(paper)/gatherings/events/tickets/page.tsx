"use client";
import { CompactListSummary } from "@/components/shared/compact-list-summary";
import { SearchNoResults } from "@/components/shared/search-no-results";
import { useListFilterState } from "@/hooks/use-list-filter-state";
import { useListSearch } from "@/hooks/use-list-search";


import { ErrorState } from "@/components/shared/error-state";

import { formatStatusLabel } from "@/lib/status-label";


import { collectionLabel } from "@/lib/collection-label";

import { EventPicker,useEventPickerEvents } from "@/components/events/event-picker";

import { DialogClose,DialogFooter } from "@/components/ui/dialog";

import { FormSection } from "@/components/shared/form-section";

import { FormDialogContent } from "@/components/shared/form-dialog";

import { ListToolbar } from "@/components/shared/list-toolbar";

import { MemberCombobox } from "@/components/members/member-combobox";
import { EmptyState,ListPaginationFooter,PersonAvatar } from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { StatCard,Tag } from "@/components/paper/stat";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { Button } from "@/components/ui/button";
import {
Dialog,
DialogDescription,
DialogHeader,
DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNaira } from "@/hooks/use-analytics";
import { useAllTickets,useCreateTicket,useEventTiers,type AllTicketItem } from "@/hooks/use-events";
import { formatDate } from "@/hooks/use-media";
import { usePermissions } from "@/hooks/use-permissions";
import { generateTicketPDF } from "@/lib/ticket-pdf";
import { getToastErrorMessage,toast } from "@/lib/toast";
import { Download,Ticket,UserPlus,Users } from "lucide-react";
import Link from "next/link";
import { useRouter,useSearchParams } from "next/navigation";
import * as React from "react";
import { Suspense } from "react";

const PAGE_SIZE = 15;

function TicketsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can, ready } = usePermissions();
  const canAssign = ready && can("events:tickets", "create");

  const [eventId, setEventId] = useListFilterState("eventId", searchParams.get("event") ?? "");
  const [page, setPage] = useListFilterState("page", 1);
  const [perPage, setPerPage] = useListFilterState("perPage", PAGE_SIZE);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignMember, setAssignMember] = React.useState<{ id: string; name: string } | null>(null);
  const [assignTier, setAssignTier] = React.useState("");
  const [pdfBusy, setPdfBusy] = React.useState<string | null>(null);

  const events = useEventPickerEvents();
  const tiers = useEventTiers(eventId);
  const tickets = useAllTickets({ eventId: eventId || undefined, page, limit: perPage });
  const createTicket = useCreateTicket();

  const eventList = events.data?.data ?? [];
  const selected = eventList.find((e) => e.eventId === eventId);
  const { rows, query: listQuery, clearSearch, search: listSearch } = useListSearch(tickets.data?.data ?? [], "query", "Search tickets on this page…");
  const total = tickets.data?.total ?? 0;
  const usedCount = rows.filter((t) => t.usedAt).length;
  const paidEvent = !!selected && !selected.isFree;

  const eventReady = events.isSuccess && !events.isError && !!selected;
  const assignmentReady = canAssign && !!eventId && eventReady && tickets.isSuccess && !tickets.isError && (!paidEvent || (tiers.isSuccess && !tiers.isError));

  const download = async (ticket: AllTicketItem) => {
    setPdfBusy(ticket.ticketId);
    try {
      await generateTicketPDF(ticket);
    } catch (e) {
      toast.error("Couldn't build the ticket", { description: getToastErrorMessage(e, "Try again shortly.") });
    } finally {
      setPdfBusy(null);
    }
  };

  const assign = () => {
    if (!assignmentReady) return;
    if (!eventId || !assignMember) { toast.error("Pick the person first."); return; }
    createTicket.mutate(
      { eventId, input: { memberId: assignMember.id, tierId: paidEvent && assignTier ? assignTier : undefined } },
      {
        onSuccess: () => {
          toast.success(`Ticket assigned to ${assignMember.name}.`);
          setAssignOpen(false);
          setAssignMember(null);
          setAssignTier("");
        },
        onError: (e) => toast.error(getToastErrorMessage(e, "Couldn't assign the ticket. Capacity or duplicate rules may apply.")),
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gatherings · Events"
        title="Issued tickets."
        description="Assign, print and track tickets to keep event entry running smoothly."
        actions={
          assignmentReady ? (
            <Button className="h-9 gap-1.5 rounded-full text-sm" onClick={() => setAssignOpen(true)}>
              <UserPlus className="size-3.5" /> Assign ticket
            </Button>
          ) : null
        }
      />

      <ListToolbar search={listSearch}>
<EventPicker query={events} value={eventId}
          onValueChange={value => { setEventId(value); setPage(1); router.replace(`/gatherings/events/tickets${value ? `?event=${value}` : ""}`); }} />
{eventReady ? (
          <span className="flex items-center gap-1.5 text-xs text-ink-faint">
            {paidEvent ? <Tag tone="gold">Paid</Tag> : <Tag tone="moss">Free</Tag>}
            {tiers.isError ? <span>Tier information unavailable</span> : tiers.isPending ? <Skeleton className="inline-block h-4 w-16" /> : (tiers.data ?? []).length ? <span>{(tiers.data ?? []).length} {collectionLabel((tiers.data ?? []).length, "tiers")}</span> : paidEvent ? <span>no tiers (flat price)</span> : null}
          </span>
        ) : null}
{eventId ? (
          <Link href={`/gatherings/events/tiers?event=${encodeURIComponent(eventId)}`} className="ml-auto text-sm text-brand hover:underline">
            Manage tiers →
          </Link>
        ) : null}
</ListToolbar>

      {eventId ? (
        <>
          {tiers.isError ? <ErrorState title="Unable to load ticket tiers" /> : null}
          <CompactListSummary className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tickets.isPending ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />) : <>
            <StatCard unavailable={tickets.isError} label="Tickets issued" value={total} tone="brand" icon={<Ticket className="size-4" />} />
            <StatCard unavailable={tickets.isError} label="Used this page" value={usedCount} tone="moss" deltaLabel={tickets.isError ? "Please try again" : rows.length ? `${Math.round((usedCount / rows.length) * 100)}%` : "Not available"} />
            <StatCard unavailable={tickets.isError} label="Open this page" value={rows.length - usedCount} tone="gold" />
            </>}
            {events.isPending ? <Skeleton className="h-32 rounded-2xl" /> : <StatCard unavailable={!eventReady} label="Capacity" value={selected?.capacity ?? 0} tone="sky" deltaLabel="event seats" />}
          </CompactListSummary>

          {tickets.isError ? (
            <ErrorState title="Unable to load issued tickets" />
          ) : tickets.isPending ? (
            <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
          ) : rows.length === 0 ? (
            (listQuery.trim() ? <SearchNoResults onClear={clearSearch} /> : <EmptyState
              icon={<Users />}
              title="No tickets issued yet"
              description={paidEvent ? "Sales appear here automatically; you can also seat someone by hand." : "Free events still track attendance at the desk. Claim happens member-side."}
              action={assignmentReady ? <Button size="sm" variant="outline" className="rounded-full border-line text-sm" onClick={() => setAssignOpen(true)}>Assign the first</Button> : undefined}
            />)
          ) : (
            <RegisterListAdapter className="paper-card min-w-[960px] divide-y divide-line/70 overflow-hidden rounded-2xl" tableId="gatherings-events-tickets-1" records={rows ?? []} recordKey="ticketId">
              <div className="rule-label grid grid-cols-[minmax(0,1.6fr)_1fr_0.8fr_1fr_0.8fr_auto] items-center gap-3 border-b border-line px-5 py-2.5">
                <span>Holder</span>
                <span>Code</span>
                <span>Tier</span>
                <span>Status</span>
                <span className="text-right">Issued</span>
                <span className="text-right">Actions</span>
              </div>
              {rows.map((ticket) => (
                <div key={ticket.ticketId} className="grid grid-cols-[minmax(0,1.6fr)_1fr_0.8fr_1fr_0.8fr_auto] items-center gap-3 px-5 py-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <PersonAvatar name={ticket.memberName ?? ticket.visitorName ?? "Unassigned"} size="xs" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{ticket.memberName ?? ticket.visitorName ?? "Unassigned"}</span>
                      {ticket.visitorId ? <span className="block text-xs text-ink-faint">visitor</span> : null}
                    </span>
                  </span>
                  <span className="truncate font-mono text-xs text-ink-faint">{ticket.code}</span>
                  <span className="truncate text-sm text-ink-soft">{ticket.tierName ?? "General"}</span>
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <Tag tone={ticket.usedAt ? "moss" : ticket.status === "cancelled" || ticket.status === "refunded" ? "rose" : "gold"} dot>
                      {formatStatusLabel(ticket.usedAt ? "used" : ticket.status)}
                    </Tag>
                    {ticket.pricePaid ? <span className="num text-xs text-ink-faint">{formatNaira(ticket.pricePaid)}</span> : null}
                  </span>
                  <span className="num whitespace-nowrap text-right text-xs text-ink-faint">{formatDate(ticket.createdAt)}</span>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="ml-auto h-7 gap-1 rounded-full text-xs"
                    disabled={pdfBusy === ticket.ticketId}
                    onClick={() => download(ticket)}
                  >
                    <Download className="size-3" /> {pdfBusy === ticket.ticketId ? "…" : "PDF"}
                  </Button>
                </div>
              ))}
              <ListPaginationFooter visibleMatches={listQuery.trim() ? rows.length : undefined}
                page={page}
                perPage={perPage}
                total={total}
                onPageChange={setPage}
                onPerPageChange={setPerPage}
                itemName="tickets"
                pending={tickets.isFetching}
              />
            </RegisterListAdapter>
          )}
        </>
      ) : events.isSuccess && eventList.length ? (
        <EmptyState
          icon={<Ticket />}
          title="Choose an event to review its tickets"
          description="Review issued tickets, seat counts and printable A5 event tickets."
        />
      ) : null}

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <FormDialogContent className="rounded-2xl border-line bg-card">
          <DialogHeader>
            <DialogTitle className="font-display">Seat someone by hand</DialogTitle>
            <DialogDescription className="text-sm">Create a named ticket to help attendees get through the queue.</DialogDescription>
          </DialogHeader>
          <FormSection title="Details">
            {!assignmentReady ? <p role="alert" className="text-sm text-destructive">Ticket information is unavailable. Close this dialog and try again.</p> : null}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Member</p>
                <MemberCombobox
                  value={assignMember?.id ?? ""}
                  onChange={(id, member) => setAssignMember(id ? { id, name: `${member?.firstName ?? ""} ${member?.lastName ?? ""}`.trim() || "the member" } : null)}
                  placeholder="Search a member…"
                />
              </div>
              {paidEvent && (tiers.data ?? []).length ? (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Tier</p>
                  <select value={assignTier} onChange={(e) => setAssignTier(e.target.value)} className="h-10 w-full rounded-lg border border-line bg-card px-2 text-sm outline-none" aria-label="Tier">
                    <option value="">General (no tier)</option>
                    {(tiers.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} · {formatNaira(t.price)}</option>)}
                  </select>
                </div>
              ) : null}

            </div>
          </FormSection>
<DialogFooter>
<DialogClose asChild><Button type="button" variant="outline" disabled={createTicket.isPending}>Cancel</Button></DialogClose>
<Button className="h-10 gap-2 rounded-lg text-sm" disabled={!assignmentReady || !assignMember || createTicket.isPending} onClick={assign}>
                <UserPlus className="size-4" /> {createTicket.isPending ? "Assigning…" : "Assign ticket"}
              </Button>
</DialogFooter>
        </FormDialogContent>
      </Dialog>
    </div>
  );
}

export default function TicketsPage() {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-6 w-40" /><Skeleton className="h-64 rounded-2xl" /></div>}>
      <TicketsInner />
    </Suspense>
  );
}

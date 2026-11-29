"use client";

import { PageQueryError } from "@/components/shared/page-query-error";

import { collectionLabel } from "@/lib/collection-label";

import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  UserRoundSearch,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/paper/section";
import { PageTour, type TourStep } from "@/components/tours/page-tour";
import { useCurrentProfile } from "@/hooks/use-profile";
import { StatCard, Tag } from "@/components/paper/stat";
import { EmptyState, PersonAvatar } from "@/components/paper/primitives";
import { StaggerGroup, StaggerItem } from "@/components/paper/motion/primitives";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissions } from "@/hooks/use-permissions";
import { useMembersList } from "@/hooks/use-members";
import { useVisitorsStats } from "@/hooks/use-visitors";
import { useRiskScores } from "@/hooks/use-pastoral";
import { useAnalyticsGiving } from "@/hooks/use-analytics";
import { number } from "@/lib/paper/format";

const SEGMENTS_TOUR_STEPS: TourStep[] = [
  { target: ".segments-tour-heading", title: "Explore live groups", description: "Review membership, visitor follow-up, care and giving summaries, then open their registers to explore the records." },
  { target: ".segments-tour-summary", title: "Read the overview", description: "The summary shows recent joiners, active and inactive members, and visitors in follow-up. Counts follow your account's access. A source your role cannot read contributes zero here, so zero does not always mean no matching records." },
  { target: ".segments-tour-recent", title: "Find recent joiners", description: "New this month counts members whose joined date is on or after the first of this month, among the 100 most recent members returned. It can be a partial count for larger registers. Open the directory takes you to the member register." },
  { target: ".segments-tour-active", title: "Review active members", description: "The active roll counts members with active status. Browse the roll opens the directory; choose its status filter there to view active members." },
  { target: ".segments-tour-inactive", title: "Understand the quiet list", description: "This card counts members with inactive status. Open pastoral notes leads to the care workspace, where your available records and actions depend on your permissions." },
  { target: ".segments-tour-visitors", title: "Welcome visitors", description: "Guests to welcome shows the visitor summary's in-follow-up count. Open the board takes you to visitor follow-up, where you can review the stages and available actions after this tour." },
  { target: ".segments-tour-risk", title: "Open the care radar", description: "This number is the total returned by the risk-score list, not a count filtered to a particular care level. Open the risk radar to inspect scores and apply the filters available there." },
  { target: ".segments-tour-giving", title: "Read the giving count", description: "Giving this year counts gifts since January 1. It counts transactions, not unique donors or households. Open giving analysis leads to the analytics page; check its date range before using its figures." },
  { target: ".segments-tour-destinations", title: "Use the working filters", description: "These shortcuts lead to member filters, visitor follow-up, care filters and the broadcast audience builder. Each destination has its own permissions. Following a link does not save a segment or send a broadcast." },
  { target: ".segments-tour-empty", title: "When no cards are available", description: "Cards appear only for member, visitor, care or giving sources your account can read. If none are available, this message explains the access limit." },
];

export default function SegmentsPage() {
  const { can, ready } = usePermissions();
  const { data: profile } = useCurrentProfile();

  const canMembers = ready && can("members:all", "read");
  const canVisitors = ready && can("visitors:list", "read");
  const canRisk = ready && can("pastoral:risk-scores", "read");
  const canGiving = ready && can("analytics:giving", "read");

  const startOfMonth = `${new Date().toISOString().slice(0, 7)}-01`;

  const recent = useMembersList(
    { limit: 100, sortBy: "member_since", sortOrder: "desc" },
    { enabled: canMembers },
  );
  const active = useMembersList({ status: "active", limit: 1 }, { enabled: canMembers });
  const quiet = useMembersList({ status: "inactive", limit: 1 }, { enabled: canMembers });
  const visitors = useVisitorsStats();
  const risk = useRiskScores({ limit: 1 });
  const yearStart = `${new Date().getFullYear()}-01-01`;
  const giving = useAnalyticsGiving({ startDate: yearStart });

  const memberPage = recent.data?.data ?? [];
  const freshFaces = memberPage.filter((m) => m.memberSince >= startOfMonth);

  if (!ready) {
    return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>;
  }

  const anyRail = canMembers || canVisitors || canRisk || canGiving;

  if ((canMembers && (recent.isError || active.isError || quiet.isError)) || (canVisitors && visitors.isError) || (canRisk && risk.isError) || (canGiving && giving.isError)) return <PageQueryError title="Segments" />;

  return (
    <div className="space-y-6">
      <PageHeader
        className="segments-tour-heading"
        eyebrow="People · Segments"
        title="People at a glance."
        description="Explore live summaries for membership, visitor follow-up, care and giving."
        actions={<PageTour page="Segments" account={profile ? `${profile.churchId}:${profile.profileId}` : undefined} ready={ready} steps={SEGMENTS_TOUR_STEPS} />}
      />

      {!anyRail ? (
        <div className="segments-tour-empty">
          <EmptyState
            icon={<Users />}
            title="No summaries available"
            description="Your account does not have access to member, visitor, care or giving summaries."
          />
        </div>
      ) : (
        <>
          <div className="segments-tour-summary grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Joined this month" value={canMembers ? freshFaces.length : 0} tone="brand" icon={<UserRoundSearch className="size-4" />} deltaLabel="Among the 100 most recent members" />
            <StatCard label="Active roll" value={canMembers ? active.data?.meta?.total ?? 0 : 0} tone="moss" />
            <StatCard label="On the quiet list" value={canMembers ? quiet.data?.meta?.total ?? 0 : 0} tone="sky" deltaLabel="inactive status" />
            <StatCard label="Guests in follow-up" value={canVisitors ? visitors.data?.inFollowUp ?? 0 : 0} tone="gold" icon={<HeartHandshake className="size-4" />} />
          </div>

          <StaggerGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {canMembers ? (
              <StaggerItem>
                <SegmentCard
                  tone="brand"
                  tourTarget="recent"
                  title="New this month"
                  blurb="Members who joined this month, among the 100 most recent members."
                  count={freshFaces.length}
                  faces={freshFaces.slice(0, 5).map((m) => ({ name: `${m.firstName} ${m.lastName}`, photoUrl: m.photoUrl }))}
                  href="/people/members"
                  cta="Open the directory"
                />
              </StaggerItem>
            ) : null}
            {canMembers ? (
              <StaggerItem>
                <SegmentCard
                  tone="moss"
                  tourTarget="active"
                  title="The active roll"
                  blurb="Members whose membership status is active."
                  count={active.data?.meta?.total ?? 0}
                  href="/people/members"
                  cta="Browse the roll"
                  loading={active.isLoading}
                />
              </StaggerItem>
            ) : null}
            {canMembers ? (
              <StaggerItem>
                <SegmentCard
                  tone="sky"
                  tourTarget="inactive"
                  title="Inactive members"
                  blurb="Inactive members who may need a follow-up."
                  count={quiet.data?.meta?.total ?? 0}
                  href="/people/pastoral"
                  cta="Open pastoral notes"
                  loading={quiet.isLoading}
                />
              </StaggerItem>
            ) : null}
            {canVisitors ? (
              <StaggerItem>
                <SegmentCard
                  tone="gold"
                  tourTarget="visitors"
                  title="Guests to welcome"
                  blurb="Visitors with follow-up in progress."
                  count={visitors.data?.inFollowUp ?? 0}
                  href="/people/visitors/follow-up"
                  cta="Open the board"
                />
              </StaggerItem>
            ) : null}
            {canRisk ? (
              <StaggerItem>
                <SegmentCard
                  tone="rose"
                  tourTarget="risk"
                  title="On the radar"
                  blurb="People returned by the care risk-score register. Open the radar to review their levels."
                  count={risk.data?.meta?.total ?? 0}
                  href="/people/pastoral/risk"
                  cta="Open the risk radar"
                  loading={risk.isLoading}
                />
              </StaggerItem>
            ) : null}
            {canGiving ? (
              <StaggerItem>
                <SegmentCard
                  tone="brand"
                  tourTarget="giving"
                  title="Giving this year"
                  blurb={`Gifts recorded since January: ${giving.data ? `${number(giving.data.count)} ${collectionLabel(giving.data.count, "gifts")} counted` : "the ledger is waiting"}.`}
                  count={giving.data?.count ?? 0}
                  href="/insights/analytics/giving"
                  cta="Open giving analysis"
                />
              </StaggerItem>
            ) : null}
          </StaggerGroup>

          <div className="segments-tour-destinations paper-card rounded-2xl p-5">
            <p className="rule-label mb-2">Explore the registers</p>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href="/people/members" className="rounded-full border border-line bg-card px-3 py-1.5 hover:border-brand/40">Members status &amp; branch filters</Link>
              <Link href="/people/visitors" className="rounded-full border border-line bg-card px-3 py-1.5 hover:border-brand/40">Visitor follow-up filters</Link>
              <Link href="/people/pastoral/risk" className="rounded-full border border-line bg-card px-3 py-1.5 hover:border-brand/40">Care level filters</Link>
              <Link href="/connect/broadcasts" className="rounded-full border border-line bg-card px-3 py-1.5 hover:border-brand/40">Broadcast audience builder</Link>
            </div>

          </div>
        </>
      )}

    </div>
  );
}

function SegmentCard({
  tourTarget,
  tone,
  title,
  blurb,
  count,
  faces,
  href,
  cta,
  loading,
}: {
  tourTarget: string;
  tone: "brand" | "moss" | "gold" | "sky" | "rose";
  title: string;
  blurb: string;
  count: number;
  faces?: { name: string; photoUrl?: string }[];
  href: string;
  cta: string;
  loading?: boolean;
}) {
  return (
    <div className={`segments-tour-${tourTarget} paper-card flex h-full flex-col rounded-2xl p-5`}>
      <div className="flex items-start justify-between gap-2">
        <Tag tone={tone} dot>{title}</Tag>
        <span className="num font-display text-2xl font-semibold leading-none">
          {loading ? <Skeleton className="h-7 w-10" /> : number(count)}
        </span>
      </div>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{blurb}</p>
      <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
        {faces?.length ? (
          <span className="flex -space-x-2">
            {faces.map((face) => <PersonAvatar key={face.name} name={face.name} src={face.photoUrl} size="xs" className="ring-2 ring-card" />)}
          </span>
        ) : <span />}
        <Link href={href} className="flex items-center gap-1 text-sm text-brand hover:underline">
          {cta} <ArrowRight className="size-3" />
        </Link>
      </div>
    </div>
  );
}

"use client";
import { DetailHeader } from "@/components/details/detail-page";
import { useRouter } from "next/navigation";

import { useSermonManagement } from "@/components/sermons/use-sermon-management";

import { RecordQueryError } from "@/components/shared/record-query-error";
import { isMissingRecordError } from "@/lib/record-query-error";

import { DetailNavigation } from "@/components/paper/section";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Film,
  Layers,
  PencilLine,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { SectionCard } from "@/components/paper/section";
import { Tag } from "@/components/paper/stat";
import { DataList, EmptyState, FieldRow } from "@/components/paper/primitives";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useSermon,
  useSermonsList,
  useIsBookmarked,
  useToggleBookmark,
} from "@/hooks/use-sermons";
import { formatDate } from "@/hooks/use-media";
import { SermonMediaPlayer } from "@/components/sermons/sermon-player";
import { number } from "@/lib/paper/format";

function fmtDate(value?: string) {
  if (!value) return "Not available";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function duration(seconds?: number) {
  if (!seconds) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function SermonDetailPage({
  params,
}: {
  params: Promise<{ sermonId: string }>;
}) {
  const { sermonId } = React.use(params);
  const router = useRouter();
  const management = useSermonManagement(() => router.push("/library/sermons"));
  const { can, ready } = usePermissions();
  const canUpdate = ready && can("sermons", "update");

  const sermon = useSermon(sermonId);
  const bookmarked = useIsBookmarked(sermonId);
  const toggleBookmark = useToggleBookmark(sermonId);
  const related = useSermonsList({ series: sermon.data?.seriesName, limit: 6 });

  if (sermon.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-40 animate-pulse rounded bg-line" />
        <div className="aspect-video w-full animate-pulse rounded-2xl bg-line" />
      </div>
    );
  }

  if (sermon.isError && !isMissingRecordError(sermon.error)) {
    return (
      <RecordQueryError
        title="Sermon details"
        error={sermon.error}
        backHref="/library/sermons"
        backLabel="Back to the archive"
      />
    );
  }

  if (sermon.isError || !sermon.data) {
    return (
      <EmptyState
        icon={<Bookmark />}
        title="We couldn't find this message"
        description="It may have been deleted, or the link is old."
        action={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full border-line text-sm"
          >
            <Link href="/library/sermons">Back to the archive</Link>
          </Button>
        }
      />
    );
  }

  const s = sermon.data;
  const isBookmarked = !!bookmarked.data?.bookmarked;
  const siblings = (related.data?.data ?? []).filter(
    (r) => r.sermonId !== s.sermonId,
  );

  return (
    <div className="space-y-4">
      {management.dialog}
      <DetailNavigation>
        <Link
          href="/library/sermons"
          className="inline-flex items-center gap-1.5 text-sm text-ink-faint hover:text-ink"
        >
          <ArrowLeft className="size-3" /> Library · Sermons
        </Link>
      </DetailNavigation>

      <div className="space-y-4">
        <DetailHeader
          eyebrow="Sermon"
          title={s.title}
          subtitle={
            <>
              {s.speaker ?? "Unknown speaker"}
              {s.scriptureReference && (
                <span className="ml-2 font-mono text-brand">
                  {s.scriptureReference}
                </span>
              )}
              {s.durationSeconds && (
                <span className="num ml-2 text-ink-faint">
                  {duration(s.durationSeconds)}
                </span>
              )}
            </>
          }
          badges={
            <>
              {s.seriesName && (
                <Link
                  href={`/library/sermons?series=${encodeURIComponent(s.seriesName)}`}
                >
                  <Tag tone="brand">{s.seriesName}</Tag>
                </Link>
              )}
              {s.branchName && <Tag tone="sky">{s.branchName}</Tag>}
              {s.archivedAt && <Tag tone="rose">Archived</Tag>}
            </>
          }
          meta={
            <>
              {fmtDate(s.sermonDate)}
              {s.tags?.map((t) => (
                <Tag key={t} tone="gold">
                  {t}
                </Tag>
              ))}
            </>
          }
          primary={[
            {
              id: "bookmark",
              label: isBookmarked ? "Saved" : "Save",
              intent: "primary",
              icon: isBookmarked ? <BookmarkCheck /> : <Bookmark />,
              pending: toggleBookmark.isPending,
              onSelect: () =>
                toggleBookmark.mutate(isBookmarked, {
                  onSuccess: () =>
                    toast(
                      isBookmarked
                        ? "Removed from your library."
                        : "Saved to your library.",
                    ),
                }),
            },
            canUpdate && {
              id: "edit",
              label: "Edit",
              icon: <PencilLine />,
              href: `/library/sermons/${s.sermonId}/edit`,
            },
          ]}
          overflow={management
            .actions(s)
            .map((action, index) =>
              action
                ? {
                    id: `sermon-${index}`,
                    label: action.label,
                    icon: action.icon,
                    intent:
                      action.tone === "danger"
                        ? ("destructive" as const)
                        : ("secondary" as const),
                    onSelect: action.onSelect!,
                  }
                : false,
            )}
        />

        {s.audioUrl || s.videoUrl ? (
          <div data-detail-media className="paper-card space-y-5 p-5 md:p-6">
            {s.audioUrl && (
              <SermonMediaPlayer
                src={s.audioUrl}
                kind="audio"
                title={s.title}
              />
            )}
            {s.videoUrl && (
              <SermonMediaPlayer
                src={s.videoUrl}
                kind="video"
                title={s.title}
              />
            )}
          </div>
        ) : null}
      </div>

      <div
        data-detail-layout="sidebar"
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(260px,.38fr)]"
      >
        <SectionCard eyebrow="The shape of it" title="Summary">
          {s.description ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
              {s.description}
            </p>
          ) : (
            <p className="text-sm text-ink-faint">
              No summary recorded. Add one to help people find this sermon.
            </p>
          )}
          {s.audioUrl || s.videoUrl ? null : (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-faint">
              <Film className="size-3.5" /> No recording linked yet. Add audio
              or video links in the editor.
            </div>
          )}
        </SectionCard>
        <SectionCard eyebrow="Record" title="Details">
          <DataList>
            <FieldRow label="Preached">{fmtDate(s.sermonDate)}</FieldRow>
            <FieldRow label="Speaker">{s.speaker ?? "Not available"}</FieldRow>
            <FieldRow label="Scripture">
              {s.scriptureReference ?? "Not available"}
            </FieldRow>
            <FieldRow label="Series">
              {s.seriesName ?? "Not available"}
            </FieldRow>
            <FieldRow label="Length">
              {s.durationSeconds
                ? `${number(Math.round(s.durationSeconds / 60))} min`
                : "Not available"}
            </FieldRow>
            <FieldRow label="In the archive since">
              {formatDate(s.createdAt)}
            </FieldRow>
          </DataList>
        </SectionCard>
      </div>

      {s.seriesName && siblings.length ? (
        <SectionCard
          eyebrow={`More in ${s.seriesName}`}
          title="The series continues"
          actions={
            <Link
              href={`/library/sermons?series=${encodeURIComponent(s.seriesName)}`}
              className="flex items-center gap-1 text-sm text-brand hover:underline"
            >
              <Layers className="size-3" /> All parts
            </Link>
          }
          bodyClassName="p-0"
        >
          <div className="divide-y divide-line/70">
            {siblings.map((r) => (
              <Link
                key={r.sermonId}
                href={`/library/sermons/${r.sermonId}`}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
              >
                <Film className="size-3.5 shrink-0 text-ink-faint" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {r.title}
                </span>
                <span className="num shrink-0 text-xs text-ink-faint">
                  {formatDate(r.sermonDate)}
                </span>
              </Link>
            ))}
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}

"use client";
import * as React from "react";
import { DetailHeader } from "@/components/details/detail-page";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageForm } from "@/components/shared/page-form";
import { PageQueryError } from "@/components/shared/page-query-error";
import { Skeleton } from "@/components/ui/skeleton";

type Preferences = Record<
  "attendance" | "giving" | "event" | "pastoral" | "broadcast",
  boolean
>;
const categories: [keyof Preferences, string, string][] = [
  ["attendance", "Attendance", "Updates about attendance records."],
  ["giving", "Giving", "Updates about giving activity."],
  ["event", "Events", "Updates about church events."],
  ["pastoral", "Pastoral care", "Updates about care activities."],
  ["broadcast", "Announcements", "General announcements from your church."],
];
export default function NotificationPreferencesPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => api.get<Preferences>("/notifications/preferences"),
  });
  const [draft, setDraft] = React.useState<Preferences | null>(null);
  const current = draft ?? query.data;
  const dirty =
    !!current &&
    !!query.data &&
    categories.some(([key]) => current[key] !== query.data![key]);
  useUnsavedChanges(dirty);
  const save = useMutation({
    mutationFn: (value: Preferences) =>
      api.patch<Preferences>("/notifications/preferences", value),
    onSuccess: (value) => {
      client.setQueryData(["notification-preferences"], value);
      setDraft(null);
      toast.success("Notification preferences saved.");
    },
    onError: () =>
      toast.error("Could not save preferences. Your changes are still here."),
  });
  if (query.isError) return <PageQueryError title="Notification preferences" />;
  if (!current) return <Skeleton className="h-80 rounded-2xl" />;
  return (
    <PageForm
      heading={
        <DetailHeader
          eyebrow="Personal settings"
          title="Notification preferences"
          subtitle="Choose the new updates shown in your feed."
        />
      }
      isDirty={dirty}
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <p className="text-muted-foreground">
          Choose which new updates appear in your notification feed. These
          settings apply to your account only.
        </p>
        <div className="divide-y divide-line rounded-2xl border border-line bg-card px-5">
          {categories.map(([key, label, description]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-6 py-5"
            >
              <label htmlFor={`notify-${key}`}>
                <span className="block font-medium">{label}</span>
                <span className="text-sm text-muted-foreground">
                  {description}
                </span>
              </label>
              <Switch
                id={`notify-${key}`}
                checked={current[key]}
                disabled={save.isPending}
                onCheckedChange={(checked) =>
                  setDraft({ ...current, [key]: checked })
                }
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Security, billing, receipts and other essential system notices stay
          on. Existing notifications are kept. Email and SMS delivery are
          managed separately.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            disabled={!dirty || save.isPending}
            loading={save.isPending}
            onClick={() => save.mutate(current)}
          >
            Save preferences
          </Button>
          <Button
            variant="outline"
            disabled={!dirty || save.isPending}
            onClick={() => setDraft(null)}
          >
            Discard changes
          </Button>
          {!dirty && (
            <span role="status" className="text-sm text-muted-foreground">
              All changes saved
            </span>
          )}
        </div>
        <Link href="/notifications" className="text-sm underline">
          Open notification feed
        </Link>
      </div>
    </PageForm>
  );
}

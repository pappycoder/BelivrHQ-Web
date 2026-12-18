"use client";
import { PageForm } from "@/components/shared/page-form";

import { FormActions } from "@/components/shared/form-actions";

import {
  CREATE_FORM_LAYOUT,
  CreatePreviewCard,
  CreatePreviewSidebar,
} from "@/components/shared/create-preview";
import Link from "next/link";
import { cn } from "@/lib/utils";

import { ValidatedForm } from "@/components/ui/validated-form";

import {
  BranchAssignmentField,
  useBranchAssignment,
} from "@/components/shared/branch-assignment";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  SermonSectionHeading,
  sermonWorkspaceClass,
} from "./sermon-presentation";
import { FileVideo, Tags, AlignLeft, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { FreeTextCombobox } from "@/components/shared/free-text-combobox";
import { useSermonFormOptions } from "@/hooks/use-sermons";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ActionTooltip } from "@/components/ui/tooltip";
import {
  normalizeRecordingUrl,
  RECORDING_URL_ERROR,
} from "@/lib/sermon-link-policy";
import { sermonPlayer } from "@/lib/sermon-player";
import { toast, getToastErrorMessage } from "@/lib/toast";
import type { Sermon, CreateSermonInput } from "@/hooks/use-sermons";

const recordingLink = z
  .string()
  .refine(
    (value) => !value.trim() || !!normalizeRecordingUrl(value),
    RECORDING_URL_ERROR,
  );
const sermonSchema = z.object({
  audioUrl: recordingLink,
  videoUrl: recordingLink,
  title: z.string().trim().min(1, "Title is required"),
  speaker: z.string().optional(),
  sermonDate: z.string().trim().min(1, "Date is required"),
  scriptureReference: z.string().optional(),
  seriesName: z.string().optional(),
  tags: z.array(z.string()).optional(),
  durationMinutes: z.string().optional(),
  durationSeconds: z.string().optional(),
  description: z.string().optional(),
});

type SermonFormValues = z.infer<typeof sermonSchema>;

interface SermonFormProps {
  heading?: React.ReactNode;
  withPreview?: boolean;
  sermon?: Sermon;
  onSubmit: (input: CreateSermonInput) => Promise<Sermon>;
}

export function SermonForm({
  withPreview = false,
  heading,
  sermon,
  onSubmit,
}: SermonFormProps) {
  // Refetches must preserve unsaved edits; reset only when opening another sermon.
  const [savedDetails, setSavedDetails] = useState(sermon);
  const branchAssignment = useBranchAssignment(savedDetails);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(sermon?.tags ?? []);
  const saveLock = useRef(false);
  const initializedSermon = useRef<string | undefined>(undefined);
  const suggestions = useSermonFormOptions(!!sermon);

  const form = useForm<SermonFormValues>({
    resolver: zodResolver(sermonSchema),
    shouldFocusError: false,
    defaultValues: {
      audioUrl: "",
      videoUrl: "",
      title: "",
      speaker: "",
      sermonDate: "",
      scriptureReference: "",
      seriesName: "",
      tags: [],
      durationMinutes: "",
      durationSeconds: "",
      description: "",
    },
  });

  useEffect(() => {
    if (sermon && initializedSermon.current !== sermon.sermonId) {
      initializedSermon.current = sermon.sermonId;
      setSavedDetails(sermon);
      const dur = sermon.durationSeconds ?? 0;
      const mins = Math.floor(dur / 60);
      const secs = dur % 60;
      form.reset({
        audioUrl: sermon.audioUrl ?? "",
        videoUrl: sermon.videoUrl ?? "",
        title: sermon.title,
        speaker: sermon.speaker ?? "",
        sermonDate: sermon.sermonDate.slice(0, 10),
        scriptureReference: sermon.scriptureReference ?? "",
        seriesName: sermon.seriesName ?? "",
        tags: sermon.tags,
        durationMinutes: mins > 0 ? String(mins) : "",
        durationSeconds: secs > 0 ? String(secs) : "",
        description: sermon.description ?? "",
      });
      setTags(sermon.tags);
    }
  }, [sermon, form]);

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      const next = [...tags, t];
      setTags(next);
      form.setValue("tags", next, { shouldDirty: true });
    }
    setTagInput("");
  };

  const removeTag = (t: string) => {
    const next = tags.filter((x) => x !== t);
    setTags(next);
    form.setValue("tags", next, { shouldDirty: true });
  };

  const handleSubmit = async (values: SermonFormValues) => {
    if (saveLock.current) return;
    const branchPayload = branchAssignment.payload();
    if (!branchPayload) {
      return;
    }
    saveLock.current = true;
    setSaving(true);

    try {
      const mins = parseInt(values.durationMinutes || "0", 10) || 0;
      const secs = parseInt(values.durationSeconds || "0", 10) || 0;
      const input: CreateSermonInput = {
        ...branchPayload,
        audioUrl: values.audioUrl.trim()
          ? normalizeRecordingUrl(values.audioUrl)!
          : null,
        videoUrl: values.videoUrl.trim()
          ? normalizeRecordingUrl(values.videoUrl)!
          : null,
        title: values.title,
        sermonDate: values.sermonDate,
        speaker: values.speaker || undefined,
        scriptureReference: values.scriptureReference || undefined,
        seriesName: values.seriesName || undefined,
        tags,
        durationSeconds: mins * 60 + secs || undefined,
        description: values.description || undefined,
      };
      const saved = await onSubmit(input);
      setSavedDetails(saved);
      const duration = saved.durationSeconds ?? 0;
      form.reset({
        audioUrl: saved.audioUrl ?? "",
        videoUrl: saved.videoUrl ?? "",
        title: saved.title,
        speaker: saved.speaker ?? "",
        sermonDate: saved.sermonDate.slice(0, 10),
        scriptureReference: saved.scriptureReference ?? "",
        seriesName: saved.seriesName ?? "",
        tags: saved.tags,
        durationMinutes: Math.floor(duration / 60)
          ? String(Math.floor(duration / 60))
          : "",
        durationSeconds: duration % 60 ? String(duration % 60) : "",
        description: saved.description ?? "",
      });
      setTags(saved.tags);
      setTagInput("");
      toast.success(sermon ? "Sermon updated" : "Sermon created");
    } catch (error) {
      const message = getToastErrorMessage(
        error,
        "Please try again. Your selections are still available.",
      );
      toast.error("Sermon could not be saved", { description: message });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const editorActions = (
    <>
      {withPreview && (
        <Button asChild variant="ghost">
          <Link
            href={
              sermon
                ? `/library/sermons/${sermon.sermonId}`
                : "/library/sermons"
            }
          >
            Cancel
          </Link>
        </Button>
      )}
      <Button type="submit" disabled={saving} loading={saving}>
        {saving ? "Saving…" : sermon ? "Save sermon" : "Create sermon"}
      </Button>
    </>
  );

  return (
    <PageForm
      heading={heading}
      isDirty={
        form.formState.isDirty ||
        (!!savedDetails &&
          branchAssignment.value !== (savedDetails.branchId ?? ""))
      }
    >
      <Form {...form}>
        <ValidatedForm
          schemaValidation
          onSubmit={form.handleSubmit(handleSubmit)}
          data-sermon-editor
          className={cn(
            sermonWorkspaceClass,
            withPreview ? CREATE_FORM_LAYOUT : "space-y-4",
          )}
          aria-busy={saving}
        >
          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>
                  <SermonSectionHeading>Sermon Details</SermonSectionHeading>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <BranchAssignmentField assignment={branchAssignment} />
                <FormField
                  required
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Walking in Faith" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="speaker"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Speaker</FormLabel>
                        <FormControl>
                          <FreeTextCombobox
                            {...field}
                            value={field.value ?? ""}
                            label="Speakers"
                            options={suggestions.data?.speakers ?? []}
                            loading={suggestions.isLoading}
                            failed={suggestions.isError}
                            placeholder="Choose or type a speaker"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    required
                    control={form.control}
                    name="sermonDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date *</FormLabel>
                        <FormControl>
                          <Input picker="wheel" type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="scriptureReference"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scripture Reference</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Hebrews 11:1-6" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <SermonSectionHeading icon={Tags}>
                    Series & Tags
                  </SermonSectionHeading>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="seriesName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Series</FormLabel>
                      <FormControl>
                        <FreeTextCombobox
                          {...field}
                          value={field.value ?? ""}
                          label="Series"
                          options={suggestions.data?.series ?? []}
                          loading={suggestions.isLoading}
                          failed={suggestions.isError}
                          placeholder="Choose or type a series"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <FormLabel>Tags</FormLabel>
                  <div className="mt-1.5 flex gap-2">
                    <Input
                      placeholder="Add a tag and press Enter"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                    />
                    <Button type="button" variant="outline" onClick={addTag}>
                      Add
                    </Button>
                  </div>
                  {tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-medium text-primary"
                        >
                          {t}
                          <ActionTooltip label={`Remove ${t}`}>
                            <button
                              type="button"
                              onClick={() => removeTag(t)}
                              className="rounded-full p-0.5 hover:bg-primary/20"
                              aria-label={`Remove ${t}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </ActionTooltip>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <SermonSectionHeading icon={AlignLeft}>
                    Duration & Description
                  </SermonSectionHeading>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="durationMinutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            placeholder="0"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="durationSeconds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (seconds)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="59"
                            placeholder="0"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Sermon summary or notes..."
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>
                  <SermonSectionHeading icon={FileVideo}>
                    Recordings
                  </SermonSectionHeading>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Optional links. No files are uploaded.
                </p>
                {(["audioUrl", "videoUrl"] as const).map((name) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {name === "audioUrl" ? "Audio link" : "Video link"}
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            inputMode="url"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            maxLength={4096}
                            placeholder={
                              name === "audioUrl"
                                ? "https://soundcloud.com/…"
                                : "https://youtube.com/watch?v=…"
                            }
                          />
                        </FormControl>
                        <FormMessage />
                        {field.value &&
                          sermonPlayer(
                            field.value,
                            name === "audioUrl" ? "audio" : "video",
                          ) && (
                            <p className="text-sm text-muted-foreground">
                              {
                                sermonPlayer(
                                  field.value,
                                  name === "audioUrl" ? "audio" : "video",
                                )!.provider
                              }{" "}
                              · link saved with this sermon
                            </p>
                          )}
                      </FormItem>
                    )}
                  />
                ))}
                <p className="text-sm text-muted-foreground">
                  Video: YouTube, Vimeo, Loom, Wistia or direct files. Audio:
                  SoundCloud, Spotify, Apple Podcasts, Mixcloud or direct files.
                </p>
              </CardContent>
            </Card>
            {!withPreview && <FormActions>{editorActions}</FormActions>}
          </fieldset>
          {withPreview && (
            <CreatePreviewSidebar>
              <CreatePreviewCard
                editing={!!sermon}
                eyebrow="Sermon preview"
                title={form.watch("title") || "Untitled sermon"}
              >
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="rule-label">Speaker</dt>
                    <dd className="mt-1 break-words">
                      {form.watch("speaker") || "Not entered yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="rule-label">Date</dt>
                    <dd className="mt-1">
                      {form.watch("sermonDate") || "Not selected yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="rule-label">Scripture</dt>
                    <dd className="mt-1 break-words">
                      {form.watch("scriptureReference") || "Not entered yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="rule-label">Series</dt>
                    <dd className="mt-1 break-words">
                      {form.watch("seriesName") || "No series"}
                    </dd>
                  </div>
                </dl>
              </CreatePreviewCard>
              <FormActions>{editorActions}</FormActions>
            </CreatePreviewSidebar>
          )}
        </ValidatedForm>
      </Form>
    </PageForm>
  );
}

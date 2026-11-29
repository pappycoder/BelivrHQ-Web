"use client";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import {
  useArchiveSermon,
  useRestoreArchiveSermon,
  useDeleteSermon,
  type Sermon,
} from "@/hooks/use-sermons";
import { usePermissions } from "@/hooks/use-permissions";
import { useManageConfirmation } from "@/components/shared/manage-confirmation";
import { toast, getToastErrorMessage } from "@/lib/toast";
import type { RowAction } from "@/components/paper/primitives";

export function useSermonManagement(onDeleted?: () => void) {
  const { can, ready } = usePermissions();
  const archive = useArchiveSermon();
  const restore = useRestoreArchiveSermon();
  const deletion = useDeleteSermon();
  const { confirm, dialog } = useManageConfirmation();
  const actions = (sermon: Sermon): (RowAction | false)[] => [
    ready &&
      can("sermons", "update") && {
        label: sermon.archivedAt ? "Restore sermon" : "Archive sermon",
        icon: sermon.archivedAt ? <ArchiveRestore /> : <Archive />,
        onSelect: () =>
          confirm({
            title: sermon.archivedAt ? "Restore sermon?" : "Archive sermon?",
            subject: sermon.title,
            onConfirm: () =>
              (sermon.archivedAt ? restore : archive).mutateAsync(
                sermon.sermonId,
                {
                  onSuccess: () =>
                    toast.success(
                      sermon.archivedAt
                        ? "Sermon restored."
                        : "Sermon archived.",
                    ),
                  onError: (error) =>
                    toast.error(
                      getToastErrorMessage(
                        error,
                        "Couldn't update the sermon.",
                      ),
                    ),
                },
              ),
          }),
      },
    ready &&
      can("sermons", "delete") && {
        label: "Delete sermon",
        icon: <Trash2 />,
        tone: "danger",
        onSelect: () =>
          confirm({
            title: "Delete sermon?",
            subject: sermon.title,
            destructive: true,
            description: "This permanently deletes the sermon record.",
            onConfirm: () =>
              deletion.mutateAsync(sermon.sermonId, {
                onSuccess: () => {
                  toast.success("Sermon deleted.");
                  onDeleted?.();
                },
                onError: (error) =>
                  toast.error(
                    getToastErrorMessage(error, "Couldn't delete the sermon."),
                  ),
              }),
          }),
      },
  ];
  return { actions, dialog };
}

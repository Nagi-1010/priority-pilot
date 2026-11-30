"use client";

import { useMemo, useRef, useState, useTransition, type ChangeEvent } from "react";
import {
  Download,
  ExternalLink,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType,
  Presentation,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { deleteFile, fileLink, registerFile } from "@/app/[lang]/dashboard/projects/sharing-actions";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import { dirOf } from "@/i18n/config";
import { msg, type Msg } from "@/i18n/translate";
import { todayISO } from "@/lib/dashboard/dates";
import type { Person, ProjectFile } from "@/lib/sharing/queries";
import {
  can,
  canDelete,
  FILE_ACCEPT,
  fileKind,
  formatBytes,
  isPreviewable,
  PROJECT_FILES_BUCKET,
  storagePath,
  validateUpload,
  type FileKind,
  type ProjectRole,
} from "@/lib/sharing/roles";
import { createClient } from "@/lib/supabase/client";

const KIND_ICON: Record<FileKind, LucideIcon> = {
  image: FileImage,
  pdf: FileType,
  doc: FileText,
  sheet: FileSpreadsheet,
  slides: Presentation,
  text: FileText,
};

type ProjectFilesProps = {
  projectId: string;
  role: ProjectRole;
  userId: string;
  people: Person[];
  files: ProjectFile[];
};

/** «الملفات»: private Storage, 10 MB per file. Images and PDF open in the browser; the rest download. */
export function ProjectFiles({ projectId, role, userId, people, files }: ProjectFilesProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<Msg>();
  const canUpload = can(role, "comment");
  const names = useMemo(() => new Map(people.map((p) => [p.user_id, p.name])), [people]);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const invalid = validateUpload(file);
    if (invalid) return setError(invalid);

    setError(undefined);
    setUploading(true);
    try {
      const supabase = createClient();
      const path = storagePath(projectId, crypto.randomUUID(), file.name);
      // Straight to Storage (the bucket policy checks the role); then the details row.
      const { error: uploadError } = await supabase.storage
        .from(PROJECT_FILES_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        console.error("[files] upload failed:", uploadError.message);
        return setError(msg("sharing.files.errors.uploadFailed"));
      }
      const res = await registerFile(projectId, { path, name: file.name, size: file.size, type: file.type });
      if (res.error) return setError(res.error);
      toast(t("sharing.toasts.uploaded"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      {canUpload ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Each part isolated so the Latin names and "10 MB" keep their order in Arabic. */}
          <p className="text-xs text-ink-subtle">
            <span dir={dirOf(t.locale)}>{t("sharing.files.maxSize", { size: "⁦10 MB⁩" })}</span>
            <span aria-hidden="true"> · </span>
            <span dir={dirOf(t.locale)}>{t("sharing.files.types")}</span>
          </p>
          <input ref={inputRef} type="file" accept={FILE_ACCEPT} onChange={onPick} className="sr-only" tabIndex={-1} aria-hidden="true" />
          <Button size="sm" onClick={() => inputRef.current?.click()} disabled={uploading} className="shadow-brand">
            {uploading ? <Spinner /> : <Upload className="size-4" aria-hidden="true" />}
            {uploading ? t("sharing.files.uploading") : t("sharing.files.upload")}
          </Button>
        </div>
      ) : (
        <p role="status" className="flex items-center gap-2 text-sm text-ink-muted">
          <Eye className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          {t("sharing.files.readOnly")}
        </p>
      )}

      {error && <Alert tone="error">{t(error)}</Alert>}

      {files.length === 0 ? (
        <EmptyState icon={FileText} title={t("sharing.files.empty")} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          {files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              uploader={file.uploaded_by ? (names.get(file.uploaded_by) ?? t("sharing.members.formerMember")) : t("sharing.members.formerMember")}
              deletable={canDelete("file", role, file.uploaded_by, userId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileRow({ file, uploader, deletable }: { file: ProjectFile; uploader: string; deletable: boolean }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<Msg>();
  const Icon = KIND_ICON[fileKind(file.mime_type)];
  const previewable = isPreviewable(file.mime_type);

  const open = (download: boolean) => {
    setError(undefined);
    // Opened before the await so the browser doesn't block it as a pop-up.
    const tab = download ? null : window.open("about:blank", "_blank");
    startTransition(async () => {
      const res = await fileLink(file.id, download);
      if (res.error || !res.url) {
        tab?.close();
        return setError(res.error ?? msg("sharing.files.errors.openFailed"));
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = res.url;
      } else {
        window.location.href = res.url; // attachment: downloads without leaving the page
      }
    });
  };

  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p dir="auto" className="auto-dir truncate text-sm font-medium text-ink">
          {file.name}
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-subtle">
          <span dir="ltr" className="tabular">
            {formatBytes(file.size)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{uploader}</span>
          <span aria-hidden="true">·</span>
          <span>{t.date(todayISO(new Date(file.created_at)))}</span>
        </p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-danger-700">
            {t(error)}
          </p>
        )}
      </div>
      {pending && <Spinner className="size-4 text-ink-subtle" />}
      {previewable && (
        <IconButton label={t("sharing.files.open", { name: file.name })} onClick={() => open(false)} disabled={pending}>
          <ExternalLink className="size-4" aria-hidden="true" />
        </IconButton>
      )}
      <IconButton label={t("sharing.files.download", { name: file.name })} onClick={() => open(true)} disabled={pending}>
        <Download className="size-4" aria-hidden="true" />
      </IconButton>
      {deletable && (
        <ConfirmDialog
          title={t("sharing.files.deleteConfirm.title")}
          message={t("sharing.files.deleteConfirm.message", { name: file.name })}
          confirmLabel={t("sharing.files.deleteConfirm.confirm")}
          successMessage={t("sharing.toasts.fileDeleted")}
          onConfirm={() => deleteFile(file.id)}
          trigger={(openDialog) => (
            <IconButton
              label={t("sharing.files.delete", { name: file.name })}
              onClick={openDialog}
              className="hover:bg-danger-50 hover:text-danger-700"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </IconButton>
          )}
        />
      )}
    </li>
  );
}

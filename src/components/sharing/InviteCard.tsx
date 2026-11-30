"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, FolderKanban, X } from "lucide-react";
import { acceptInvite, declineInvite } from "@/app/[lang]/dashboard/projects/sharing-actions";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
import type { PendingInvite } from "@/lib/sharing/queries";
import { projectHref, ROLE_LABELS } from "@/lib/sharing/roles";

/** One invite with «قبول» / «رفض». Accepting opens the project. */
export function InviteCard({ invite }: { invite: PendingInvite }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"accept" | "decline">();
  const [error, setError] = useState<Msg>();
  const role = t(ROLE_LABELS[invite.role]);

  const respond = (kind: "accept" | "decline") => {
    setBusy(kind);
    setError(undefined);
    startTransition(async () => {
      if (kind === "accept") {
        const res = await acceptInvite(invite.id);
        if (res.error) return setError(res.error);
        toast(t("sharing.toasts.accepted", { project: invite.project_name }));
        router.push(projectHref(res.projectId ?? invite.project_id));
      } else {
        const res = await declineInvite(invite.id);
        if (res.error) return setError(res.error);
        toast(t("sharing.toasts.declined"));
      }
    });
  };

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-brand-700 ring-1 ring-brand-200">
          <FolderKanban className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm leading-6 text-ink">
            {invite.inviter_name
              ? t("sharing.invites.from", { name: invite.inviter_name, project: invite.project_name, role })
              : t("sharing.invites.noName", { project: invite.project_name, role })}
          </p>
          {error && (
            <p role="alert" className="mt-1 text-xs text-danger-700">
              {t(error)}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
        <Button variant="secondary" size="sm" disabled={pending} onClick={() => respond("decline")}>
          {pending && busy === "decline" ? <Spinner /> : <X className="size-4" aria-hidden="true" />}
          {t("sharing.invites.decline")}
        </Button>
        <Button size="sm" disabled={pending} onClick={() => respond("accept")}>
          {pending && busy === "accept" ? <Spinner /> : <Check className="size-4" aria-hidden="true" />}
          {t("sharing.invites.accept")}
        </Button>
      </div>
    </li>
  );
}

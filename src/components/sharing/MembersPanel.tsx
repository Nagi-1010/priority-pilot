"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Link2, LogOut, Mail, UserMinus, UserPlus, Users, X } from "lucide-react";
import {
  cancelInvite,
  changeMemberRole,
  inviteMember,
  leaveProject,
  removeMember,
  type InviteState,
} from "@/app/[lang]/dashboard/projects/sharing-actions";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
import type { OwnerInvite, Person } from "@/lib/sharing/queries";
import {
  can,
  inviteLinkPath,
  MEMBER_ROLES,
  ROLE_HINTS,
  ROLE_LABELS,
  type MemberRole,
  type ProjectRole,
} from "@/lib/sharing/roles";

type MembersPanelProps = {
  projectId: string;
  projectName: string;
  role: ProjectRole;
  userId: string;
  people: Person[];
  /** Owner only. */
  invites: OwnerInvite[];
};

/** «الأعضاء»: who is in the project and with which role; the owner invites and manages. */
export function MembersPanel({ projectId, projectName, role, userId, people, invites }: MembersPanelProps) {
  const t = useT();
  const router = useRouter();
  const isOwner = can(role, "manage");

  return (
    <div className="space-y-6">
      {isOwner && <InviteForm projectId={projectId} />}

      <Card aria-labelledby="members-heading">
        <CardHeader
          id="members-heading"
          icon={Users}
          title={t("sharing.tabs.members")}
          action={<span className="text-xs text-ink-subtle">{t("sharing.members.count", { count: people.length })}</span>}
        />
        <ul className="divide-y divide-line border-t border-line">
          {people.map((person) => (
            <MemberRow
              key={person.user_id}
              projectId={projectId}
              person={person}
              isMe={person.user_id === userId}
              canManage={isOwner}
            />
          ))}
        </ul>
        {isOwner && people.length <= 1 && (
          <p className="border-t border-line px-5 py-4 text-sm text-ink-muted">{t("sharing.members.notShared")}</p>
        )}
      </Card>

      {isOwner && invites.length > 0 && (
        <Card aria-labelledby="invites-heading">
          <CardHeader id="invites-heading" icon={Mail} title={t("sharing.invite.pendingTitle")} />
          <ul className="divide-y divide-line border-t border-line">
            {invites.map((invite) => (
              <PendingInviteRow key={invite.id} invite={invite} />
            ))}
          </ul>
        </Card>
      )}

      {!isOwner && (
        <ConfirmDialog
          title={t("sharing.members.leaveConfirm.title")}
          message={t("sharing.members.leaveConfirm.message", { name: projectName })}
          confirmLabel={t("sharing.members.leaveConfirm.confirm")}
          successMessage={t("sharing.toasts.left")}
          onConfirm={async () => {
            const res = await leaveProject(projectId);
            if (!res.error) router.push("/dashboard/projects");
            return res;
          }}
          trigger={(open) => (
            <Button variant="secondary" size="sm" onClick={open} className="hover:border-danger-200 hover:text-danger-700">
              <LogOut className="size-4 ltr:-scale-x-100" aria-hidden="true" />
              {t("sharing.members.leave")}
            </Button>
          )}
        />
      )}
    </div>
  );
}

function InviteForm({ projectId }: { projectId: string }) {
  const t = useT();
  const [state, setState] = useState<InviteState>({});
  const [pending, startTransition] = useTransition();
  const [role, setRole] = useState<MemberRole>("commenter");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "");
    startTransition(async () => {
      const next = await inviteMember(projectId, email, role);
      setState(next);
      if (next.invited) {
        form.reset();
        const link = `${window.location.origin}${inviteLinkPath(next.invited.id)}`;
        toast(t("sharing.toasts.invited", { email: next.invited.email }), "success");
        void copy(link).then((ok) => ok && toast(t("sharing.toasts.linkCopied")));
      }
    });
  }

  return (
    <Card aria-labelledby="invite-heading">
      <CardHeader id="invite-heading" icon={UserPlus} title={t("sharing.invite.title")} />
      <form onSubmit={onSubmit} noValidate className="space-y-4 border-t border-line px-5 py-5">
        {state.error && <Alert tone="error">{t(state.error)}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Input
            name="email"
            type="email"
            label={t("sharing.invite.email")}
            placeholder="name@company.com"
            autoComplete="off"
            ltr
            error={state.fieldErrors?.email}
            onInput={() => state.fieldErrors?.email && setState({})}
          />
          <Select
            name="role"
            label={t("sharing.invite.role")}
            value={role}
            onChange={(e) => setRole(e.target.value as MemberRole)}
            error={state.fieldErrors?.role}
          >
            {MEMBER_ROLES.map((r) => (
              <option key={r} value={r}>
                {t.cap(ROLE_LABELS[r])}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-xs text-ink-subtle">{t(ROLE_HINTS[role])}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">{t("sharing.invite.note")}</p>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? <Spinner /> : <UserPlus className="size-4" aria-hidden="true" />}
            {pending ? t("sharing.invite.pending") : t("sharing.invite.submit")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function MemberRow({
  projectId,
  person,
  isMe,
  canManage,
}: {
  projectId: string;
  person: Person;
  isMe: boolean;
  canManage: boolean;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<Msg>();
  const editable = canManage && person.role !== "owner";

  return (
    <li className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={person.name} size="sm" />
        <div className="min-w-0">
          <p dir="auto" className="auto-dir truncate text-sm font-medium text-ink">
            {person.name}
            {isMe && <span className="ms-1.5 text-xs font-normal text-ink-subtle">({t("sharing.members.you")})</span>}
          </p>
          <p dir="ltr" className="truncate text-xs text-ink-subtle rtl:text-right">
            {person.email}
          </p>
          {error && (
            <p role="alert" className="mt-1 text-xs text-danger-700">
              {t(error)}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
        {editable ? (
          <>
            {pending && <Spinner className="size-4 text-ink-subtle" />}
            <Select
              name={`role-${person.user_id}`}
              aria-label={t("sharing.members.roleOf", { name: person.name })}
              size="sm"
              defaultValue={person.role}
              disabled={pending}
              className="min-w-32"
              onChange={(e) => {
                const next = e.target.value as MemberRole;
                startTransition(async () => {
                  const res = await changeMemberRole(projectId, person.user_id, next);
                  setError(res.error);
                  if (!res.error) toast(t("sharing.toasts.roleChanged", { name: person.name, role: t(ROLE_LABELS[next]) }));
                });
              }}
            >
              {MEMBER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t.cap(ROLE_LABELS[r])}
                </option>
              ))}
            </Select>
            <ConfirmDialog
              title={t("sharing.members.removeConfirm.title")}
              message={t("sharing.members.removeConfirm.message", { name: person.name })}
              confirmLabel={t("sharing.members.removeConfirm.confirm")}
              successMessage={t("sharing.toasts.removed")}
              onConfirm={() => removeMember(projectId, person.user_id)}
              trigger={(open) => (
                <IconButton
                  label={t("sharing.members.remove", { name: person.name })}
                  onClick={open}
                  className="hover:bg-danger-50 hover:text-danger-700"
                >
                  <UserMinus className="size-4" aria-hidden="true" />
                </IconButton>
              )}
            />
          </>
        ) : (
          <Badge tone={person.role === "owner" ? "brand" : "neutral"}>{t.cap(ROLE_LABELS[person.role])}</Badge>
        )}
      </div>
    </li>
  );
}

function PendingInviteRow({ invite }: { invite: OwnerInvite }) {
  const t = useT();
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-canvas text-ink-subtle">
        <Mail className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p dir="ltr" className="truncate text-sm text-ink rtl:text-right">
          {invite.email}
        </p>
        <p className="text-xs text-ink-subtle">{t.cap(ROLE_LABELS[invite.role])}</p>
      </div>
      <IconButton
        label={t("sharing.invite.copyLink")}
        onClick={async () => {
          const ok = await copy(`${window.location.origin}${inviteLinkPath(invite.id)}`);
          toast(ok ? t("sharing.toasts.linkCopied") : t("sharing.errors.copyFailed"), ok ? "success" : "error");
        }}
      >
        <Link2 className="size-4" aria-hidden="true" />
      </IconButton>
      <ConfirmDialog
        title={t("sharing.invite.cancelConfirm.title")}
        message={t("sharing.invite.cancelConfirm.message", { email: invite.email })}
        confirmLabel={t("sharing.invite.cancelConfirm.confirm")}
        successMessage={t("sharing.toasts.inviteCanceled")}
        onConfirm={() => cancelInvite(invite.id)}
        trigger={(open) => (
          <IconButton label={t("sharing.invite.cancel")} onClick={open} className="hover:bg-danger-50 hover:text-danger-700">
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
    </li>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

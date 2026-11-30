import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MailQuestion } from "lucide-react";
import { InviteCard } from "@/components/sharing/InviteCard";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { EmptyState } from "@/components/ui/EmptyState";
import { getT, pageTitle } from "@/i18n/server";
import { getMyInvites } from "@/lib/sharing/queries";
import { isUuid } from "@/lib/tasks/validation";

export const generateMetadata = pageTitle("sharing.invites.pageTitle");

type Props = PageProps<"/[lang]/dashboard/projects/invite">;

/**
 * The page a copied invite link opens (?invite=<id>). Sign-in comes first (proxy). The invite shows
 * only when it is pending and for the signed-in user's confirmed email (my_pending_invites());
 * otherwise a calm "not available" message, without saying anything about the project.
 */
export default function InvitePage({ searchParams }: Props) {
  return (
    <div className="animate-fade-in mx-auto max-w-2xl space-y-6">
      <Suspense fallback={<TodaySkeleton />}>
        <InviteContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function InviteContent({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const id = (Array.isArray(sp.invite) ? sp.invite[0] : sp.invite) ?? "";
  const t = await getT();
  const invites = isUuid(id) ? await getMyInvites() : [];
  const invite = invites.find((i) => i.id === id);

  return (
    <>
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
        {t("nav.projects")}
      </Link>
      <h1 className="text-xl font-semibold tracking-tight text-ink">{t("sharing.invites.pageTitle")}</h1>
      {invite ? (
        <ul>
          <InviteCard invite={invite} />
        </ul>
      ) : (
        <EmptyState
          icon={MailQuestion}
          title={t("sharing.invites.unavailable")}
          description={t("sharing.invites.unavailableHint")}
        />
      )}
    </>
  );
}


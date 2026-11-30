import Link from "next/link";
import { ArrowLeft, FolderKanban } from "lucide-react";
import { deadlineBadge } from "@/components/dashboard/ProjectProgress";
import { Badge } from "@/components/ui/Badge";
import { cardClasses } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT } from "@/i18n/server";
import { daysBetween } from "@/lib/dashboard/dates";
import type { Person, SharedWithMe } from "@/lib/sharing/queries";
import { projectHref, ROLE_LABELS } from "@/lib/sharing/roles";
import { PeopleStack } from "./PeopleStack";

/** «مشاريع مشتركة معي»: whole cards are links to the project page. */
export async function SharedProjectsGrid({
  items,
  peopleByProject,
  today,
  compact = false,
}: {
  items: SharedWithMe[];
  peopleByProject: Map<string, Person[]>;
  today: string;
  compact?: boolean;
}) {
  const t = await getT();
  return (
    <ul className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 ${compact ? "gap-3" : "gap-4"}`}>
      {items.map(({ project, role, ownerName, total, done, percent }) => {
        const people = peopleByProject.get(project.id) ?? [];
        const daysLeft = project.delivery_date ? daysBetween(today, project.delivery_date) : null;
        const d = deadlineBadge(daysLeft, total > 0 && percent === 100);
        return (
          <li key={project.id}>
            <Link
              href={projectHref(project.id)}
              className={`${cardClasses(true)} flex h-full flex-col ${compact ? "p-4" : "p-5"} outline-none focus-visible:ring-2 focus-visible:ring-brand-200`}
            >
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-info-50 text-info-700">
                  <FolderKanban className="lift-icon size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="auto-dir truncate text-sm font-semibold text-ink">
                    {project.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-subtle">{t("sharing.owner", { name: ownerName })}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Badge tone="neutral">{t.cap(ROLE_LABELS[role])}</Badge>
                {d && <Badge tone={d.tone}>{t(d.label)}</Badge>}
                <span className="ms-auto">
                  <PeopleStack names={people.map((p) => p.name)} max={3} label={t("sharing.members.count", { count: people.length })} />
                </span>
              </div>
              <div className="mt-auto pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-muted">{total ? t("projects.doneOf", { done, total }) : t("projects.noTasks")}</span>
                  <span dir="ltr" className="tabular font-semibold text-ink">{percent}%</span>
                </div>
                <ProgressBar
                  value={percent}
                  tone={percent === 100 ? "success" : "brand"}
                  label={t("projects.progressOf", { name: project.name })}
                  className="mt-2"
                />
                {!compact && (
                  <span className="mt-4 flex items-center justify-end gap-1 border-t border-line pt-3 text-xs font-medium text-brand-700">
                    {t("sharing.open")}
                    <ArrowLeft className="ltr:-scale-x-100 size-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

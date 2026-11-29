import Link from "next/link";
import { CalendarDays, FolderKanban, Plus } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT } from "@/i18n/server";
import { msg, type Msg } from "@/i18n/translate";
import { daysLabel } from "@/lib/dashboard/dates";
import type { ProjectProgress as Progress } from "@/lib/dashboard/metrics";

export function deadlineBadge(daysLeft: number | null, complete = false): { label: Msg; tone: BadgeTone } | null {
  if (complete) return { label: msg("projects.deadline.done"), tone: "success" };
  if (daysLeft === null) return null;
  if (daysLeft < 0) return { label: msg("projects.deadline.late", { days: daysLabel(-daysLeft) }), tone: "danger" };
  if (daysLeft === 0) return { label: msg("projects.deadline.today"), tone: "danger" };
  const left = msg("projects.deadline.left", { days: daysLabel(daysLeft) });
  return { label: left, tone: daysLeft <= 7 ? "warning" : "neutral" };
}

export async function ProjectProgress({ projects }: { projects: Progress[] }) {
  const t = await getT();
  return (
    <Card aria-labelledby="projects-heading">
      <CardHeader
        id="projects-heading"
        icon={FolderKanban}
        title={t("projects.progressTitle")}
      />
      <div className="px-5 pb-5">
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={t("projects.empty.title")}
            description={t("projects.empty.description")}
            action={
              <Link href="/dashboard/projects" className={buttonClasses("secondary", false, "sm")}>
                <Plus className="size-4" aria-hidden="true" />
                {t("projects.new")}
              </Link>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map(({ project, total, done, percent, daysLeft }) => {
              const d = deadlineBadge(daysLeft, total > 0 && percent === 100);
              return (
                <li
                  key={project.id}
                  className="group lift rounded-xl border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p dir="auto" className="auto-dir truncate text-sm font-semibold text-ink">{project.name}</p>
                      {project.goal && <p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">{project.goal}</p>}
                    </div>
                    {d && <Badge tone={d.tone}>{t(d.label)}</Badge>}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      {total ? t("projects.doneOf", { done, total }) : t("projects.noTasks")}
                    </span>
                    <span className="tabular font-semibold text-ink">{percent}%</span>
                  </div>
                  <ProgressBar
                    value={percent}
                    tone={percent === 100 ? "success" : "brand"}
                    label={t("projects.progressOf", { name: project.name })}
                    className="mt-2"
                  />
                  {project.delivery_date && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-subtle">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {t("projects.delivery", { date: { date: project.delivery_date, format: "short" } })}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

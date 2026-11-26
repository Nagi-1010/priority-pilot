import Link from "next/link";
import { CalendarDays, FolderKanban, Plus } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { daysLabel, formatShortDate } from "@/lib/dashboard/dates";
import type { ProjectProgress as Progress } from "@/lib/dashboard/metrics";

export function deadlineBadge(daysLeft: number | null): { label: string; tone: BadgeTone } | null {
  if (daysLeft === null) return null;
  if (daysLeft < 0) return { label: `متأخر ${daysLabel(-daysLeft)}`, tone: "danger" };
  if (daysLeft === 0) return { label: "التسليم اليوم", tone: "danger" };
  if (daysLeft <= 7) return { label: `باقٍ ${daysLabel(daysLeft)}`, tone: "warning" };
  return { label: `باقٍ ${daysLabel(daysLeft)}`, tone: "neutral" };
}

export function ProjectProgress({ projects }: { projects: Progress[] }) {
  return (
    <Card aria-labelledby="projects-heading">
      <CardHeader
        id="projects-heading"
        icon={FolderKanban}
        title="تقدّم المشاريع"
        description="نسبة المهام المنجزة وموعد التسليم لكل مشروع"
      />
      <div className="px-5 pb-5">
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="لا مشاريع بعد"
            description="أنشئ مشروعك الأول بهدفه وموعد تسليمه، وتابع تقدّمه من هنا."
            action={
              <Link href="/dashboard/projects" className={buttonClasses("secondary", false, "sm")}>
                <Plus className="size-4" aria-hidden="true" />
                مشروع جديد
              </Link>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map(({ project, total, done, percent, daysLeft }) => {
              const d = deadlineBadge(daysLeft);
              return (
                <li
                  key={project.id}
                  className="rounded-xl border border-line bg-surface p-4 transition-all duration-200 hover:border-line-strong hover:shadow-card-hover"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{project.name}</p>
                      {project.goal && <p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">{project.goal}</p>}
                    </div>
                    {d && <Badge tone={d.tone}>{d.label}</Badge>}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      {total ? `${done} من ${total} مهام` : "لا مهام بعد"}
                    </span>
                    <span className="tabular font-semibold text-ink">{percent}%</span>
                  </div>
                  <ProgressBar
                    value={percent}
                    tone={percent === 100 ? "success" : "brand"}
                    label={`تقدّم ${project.name}`}
                    className="mt-2"
                  />
                  {project.delivery_date && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-subtle">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      التسليم: {formatShortDate(project.delivery_date)}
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

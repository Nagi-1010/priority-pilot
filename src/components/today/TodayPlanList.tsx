import { getT } from "@/i18n/server";
import Link from "next/link";
import { CalendarCheck, CalendarClock, Clock, Coffee, FolderKanban, GitMerge, User } from "lucide-react";
import { ExplainPanel } from "@/components/ai/ExplainPanel";
import { StatusSelect } from "@/components/tasks/TaskActions";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { PlanItem, PlanReason, WaitingItem } from "@/lib/dashboard/today";
import { hoursLabel } from "@/lib/priority/conflicts";

const GROUPS: { reason: PlanReason; dot: string }[] = [
  { reason: "overdue", dot: "bg-danger-500" },
  { reason: "today", dot: "bg-warning-500" },
  { reason: "next", dot: "bg-brand-500" },
];

type Props = { items: PlanItem[]; today: string; projectNames: Map<string, string> };

/** Today's plan grouped by why each task is in it; quick status + «اشرح بالذكاء الاصطناعي» per task. */
export async function TodayPlanList({ items, today, projectNames }: Props) {
  const t = await getT();
  if (items.length === 0) {
    return (
      <Card>
        <div className="p-5">
          <EmptyState
            icon={Coffee}
            title={t("today.empty")}
          />
        </div>
      </Card>
    );
  }

  // items are already in plan order (overdue → today → next), so the rank is the index.
  const ranked = items.map((item, i) => ({ ...item, rank: i + 1 }));
  return (
    <Card aria-labelledby="plan-heading">
      <CardHeader
        id="plan-heading"
        icon={CalendarCheck}
        title={t("today.plan")}
      />
      <div className="border-t border-line">
        {GROUPS.map((g) => {
          const list = ranked.filter((i) => i.reason === g.reason);
          if (list.length === 0) return null;
          return (
            <section key={g.reason} aria-labelledby={`plan-${g.reason}`}>
              <h3
                id={`plan-${g.reason}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-line bg-surface-muted px-5 py-2 text-xs font-semibold text-ink"
              >
                <span className={`size-2 rounded-full ${g.dot}`} aria-hidden="true" />
                {t(`today.groups.${g.reason}`)}
                <span className="tabular text-ink-subtle">({list.length})</span>
              </h3>
              <ol className="divide-y divide-line">
                {list.map(({ task, hours, rank }) => {
                  const overdue = task.due_date !== null && task.due_date < today;
                  const project = task.project_id ? projectNames.get(task.project_id) : undefined;
                  return (
                    <li key={task.id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className="tabular mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-canvas text-xs font-semibold text-ink-muted ring-1 ring-line">
                          {rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                                  className="text-sm font-medium text-ink hover:text-brand-700 hover:underline"
                                >
                                  {task.title}
                                </Link>
                                <PriorityBadge level={task.priority.level} score={task.priority.score} />
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                                {project && (
                                  <span className="inline-flex items-center gap-1">
                                    <FolderKanban className="size-3.5" aria-hidden="true" />
                                    {project}
                                  </span>
                                )}
                                <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger-700" : ""}`}>
                                  <CalendarClock className="size-3.5" aria-hidden="true" />
                                  {task.due_date ? t.cap(relativeDueLabel(task.due_date, today)) : t("tasks.noDueDate")}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="size-3.5" aria-hidden="true" />≈ {t(hoursLabel(hours))}
                                </span>
                                {task.assignee_name && (
                                  <span className="inline-flex items-center gap-1">
                                    <User className="size-3.5" aria-hidden="true" />
                                    {task.assignee_name}
                                  </span>
                                )}
                              </div>
                            </div>
                            <StatusSelect task={task} />
                          </div>
                          {task.priority.reasons.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t("priority.reasonsLabel")}>
                              {task.priority.reasons.map((r) => (
                                <li key={r.key} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-line">
                                  {t(r)}
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-3">
                            <ExplainPanel
                              tone="light"
                              taskId={task.id}
                              savedReason={task.ai_reason}
                              savedScore={task.priority_score === null ? null : Math.round(Number(task.priority_score))}
                              currentScore={task.priority.score}
                            />
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </Card>
  );
}

/** Blocked tasks due soon: they can't start until their prerequisites are done. */
export async function WaitingList({ items, today }: { items: WaitingItem[]; today: string }) {
  if (items.length === 0) return null;
  const t = await getT();
  return (
    <Card aria-labelledby="waiting-heading">
      <CardHeader
        id="waiting-heading"
        icon={GitMerge}
        title={t("today.waiting")}
        description={t("today.waitingHint")}
      />
      <ul className="divide-y divide-line border-t border-line">
        {items.map(({ task, waitsOn }) => (
          <li key={task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
            <PriorityBadge level={task.priority.level} score={task.priority.score} />
            <span className="font-medium text-ink">{task.title}</span>
            {task.due_date && (
              <span className={`text-xs ${task.due_date < today ? "font-medium text-danger-700" : "text-ink-subtle"}`}>
                {t.cap(relativeDueLabel(task.due_date, today))}
              </span>
            )}
            {waitsOn.length > 0 && (
              <span className="basis-full text-xs text-warning-700">
                {t("today.waitsOn", { tasks: waitsOn.map((w) => w.title).join(t("common.listSeparator")) })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

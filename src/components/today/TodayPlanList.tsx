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

const GROUPS: { reason: PlanReason; title: string; hint: string; dot: string }[] = [
  { reason: "overdue", title: "متأخرة: ابدأ بها", hint: "تجاوزت موعدها ولا تنتظر شيئًا", dot: "bg-danger-500" },
  { reason: "today", title: "مستحقة اليوم", hint: "موعدها قبل نهاية اليوم", dot: "bg-warning-500" },
  { reason: "next", title: "التالي حسب الأولوية", hint: "الأعلى درجة مما يتّسع له يومك", dot: "bg-brand-500" },
];

type Props = { items: PlanItem[]; today: string; projectNames: Map<string, string> };

/** Today's plan grouped by why each task is in it; quick status + «اشرح بالذكاء الاصطناعي» per task. */
export function TodayPlanList({ items, today, projectNames }: Props) {
  if (items.length === 0) {
    return (
      <Card>
        <div className="p-5">
          <EmptyState
            icon={Coffee}
            title="لا مهام جاهزة لليوم"
            description="لا مهام متأخرة أو مستحقة اليوم، ولا مهام مفتوحة يمكن البدء بها الآن."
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
        title="خطة اليوم"
        description="غيّر الحالة إلى «منجزة» لتخرج المهمة من الخطة، واطلب من Claude شرح سبب ترتيب أي مهمة."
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
                {g.title}
                <span className="tabular text-ink-subtle">({list.length})</span>
                <span className="font-normal text-ink-subtle">· {g.hint}</span>
              </h3>
              <ol className="divide-y divide-line">
                {list.map(({ task: t, hours, rank }) => {
                  const overdue = t.due_date !== null && t.due_date < today;
                  const project = t.project_id ? projectNames.get(t.project_id) : undefined;
                  return (
                    <li key={t.id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className="tabular mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-canvas text-xs font-semibold text-ink-muted ring-1 ring-line">
                          {rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  href={`/dashboard/tasks?q=${encodeURIComponent(t.title)}`}
                                  className="text-sm font-medium text-ink hover:text-brand-700 hover:underline"
                                >
                                  {t.title}
                                </Link>
                                <PriorityBadge level={t.priority.level} score={t.priority.score} />
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                                {project && (
                                  <span className="inline-flex items-center gap-1">
                                    <FolderKanban className="size-3.5" aria-hidden="true" />
                                    {project}
                                  </span>
                                )}
                                <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger-600" : ""}`}>
                                  <CalendarClock className="size-3.5" aria-hidden="true" />
                                  {t.due_date ? relativeDueLabel(t.due_date, today) : "بلا موعد"}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="size-3.5" aria-hidden="true" />≈ {hoursLabel(hours)}
                                </span>
                                {t.assignee_name && (
                                  <span className="inline-flex items-center gap-1">
                                    <User className="size-3.5" aria-hidden="true" />
                                    {t.assignee_name}
                                  </span>
                                )}
                              </div>
                            </div>
                            <StatusSelect task={t} />
                          </div>
                          {t.priority.reasons.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="أسباب الأولوية">
                              {t.priority.reasons.map((r) => (
                                <li key={r} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-line">
                                  {r}
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-3">
                            <ExplainPanel
                              tone="light"
                              taskId={t.id}
                              savedReason={t.ai_reason}
                              savedScore={t.priority_score === null ? null : Math.round(Number(t.priority_score))}
                              currentScore={t.priority.score}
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
export function WaitingList({ items, today }: { items: WaitingItem[]; today: string }) {
  if (items.length === 0) return null;
  return (
    <Card aria-labelledby="waiting-heading">
      <CardHeader
        id="waiting-heading"
        icon={GitMerge}
        title="تنتظر مهام أخرى"
        description="مستحقة خلال يومين لكنها لا تبدأ قبل إنجاز ما تعتمد عليه، لذلك ليست في خطة اليوم."
      />
      <ul className="divide-y divide-line border-t border-line">
        {items.map(({ task: t, waitsOn }) => (
          <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
            <PriorityBadge level={t.priority.level} score={t.priority.score} />
            <span className="font-medium text-ink">{t.title}</span>
            {t.due_date && (
              <span className={`text-xs ${t.due_date < today ? "font-medium text-danger-600" : "text-ink-subtle"}`}>
                {relativeDueLabel(t.due_date, today)}
              </span>
            )}
            {waitsOn.length > 0 && (
              <span className="basis-full text-xs text-warning-700">
                تنتظر: {waitsOn.map((w) => `«${w.title}»`).join("، ")}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

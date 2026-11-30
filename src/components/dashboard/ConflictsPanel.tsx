"use client";

import { useT } from "@/i18n/client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitPullRequestArrow, Info, Lightbulb, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import { analyzeConflictsAction, checkConflictsAction, type ConflictsResult } from "@/app/[lang]/dashboard/ai-actions";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import type { PanelConflict, Severity } from "@/lib/priority/conflicts";

const SEVERITY: Record<Severity, { tone: BadgeTone; box: string }> = {
  high: { tone: "danger", box: "border-danger-200/70 bg-danger-50/50" },
  medium: { tone: "warning", box: "border-warning-200/70 bg-warning-50/50" },
  low: { tone: "neutral", box: "border-line bg-canvas" },
};

type ConflictsPanelProps = {
  /** Rule-based conflicts from `detectConflicts()` (computed on the server on every request). */
  conflicts: PanelConflict[];
  /** id → title for the tasks in `conflicts`, to link each one. */
  titles: Record<string, string>;
  /** "" = all projects. Sent to the actions so the check/analysis stays on the selected project. */
  projectId?: string;
  /** When given, renders the top toolbar (project select + «افحص التعارضات») above the panel. */
  projects?: { id: string; name: string }[];
};

type Busy = "check" | "ai" | null;

/** «تعارضات تحتاج انتباهك»: rule-based by default; Claude rewrites and ranks them on click. */
export function ConflictsPanel({ conflicts, titles, projectId = "", projects }: ConflictsPanelProps) {
  const router = useRouter();
  const t = useT();
  const [pending, startTransition] = useTransition();
  const busy = useRef<Busy>(null);
  const [running, setRunning] = useState<Busy>(null);
  const [state, setState] = useState({ list: conflicts, titles, ai: false });
  const [notice, setNotice] = useState<{ text: string; tone: "info" | "success" }>();

  const { list } = state;
  const highCount = list.filter((c) => c.severity === "high").length;

  function run(kind: Exclude<Busy, null>) {
    if (busy.current) return; // one request at a time, even before `pending` re-renders
    busy.current = kind;
    setRunning(kind);
    setNotice(undefined);
    startTransition(async () => {
      try {
        const res: ConflictsResult =
          kind === "check" ? await checkConflictsAction(projectId) : await analyzeConflictsAction(projectId);
        if (res.ok) {
          setState({ list: res.conflicts, titles: res.titles, ai: kind === "ai" });
          if (kind === "check") {
            setNotice({
              tone: "success",
              text: t("conflicts.checkDone", { count: res.conflicts.length }),
            });
            document.getElementById("conflicts")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        } else setNotice({ tone: "info", text: res.message });
      } catch {
        setNotice({ tone: "info", text: t("conflicts.requestFailed") });
      } finally {
        busy.current = null;
        setRunning(null);
      }
    });
  }

  const checkButton = (
    <Button onClick={() => run("check")} disabled={pending} aria-busy={running === "check"}>
      {running === "check" ? <Spinner /> : <ScanSearch className="size-4" aria-hidden="true" />}
      {running === "check" ? t("conflicts.checking") : t("conflicts.check")}
    </Button>
  );

  return (
    <>
      {projects && (
        <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
          <div className="w-full sm:w-72">
            <Select
              name="project"
              label={t("tasks.fields.project")}
              size="sm"
              value={projectId}
              disabled={pending}
              onChange={(e) => {
                const v = e.target.value;
                router.push(v ? `/dashboard/priorities?project=${v}` : "/dashboard/priorities");
              }}
            >
              <option value="">{t("tasks.filters.allProjects")}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="none">{t("tasks.filters.noProject")}</option>
            </Select>
          </div>
          {checkButton}
        </Card>
      )}

      <Card id="conflicts" aria-labelledby="conflicts-heading" className="scroll-mt-24">
        <CardHeader
          id="conflicts-heading"
          icon={GitPullRequestArrow}
          title={t("conflicts.title")}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {!projects && list.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => run("check")} disabled={pending}>
                  {running === "check" ? <Spinner /> : <ScanSearch className="size-4" aria-hidden="true" />}
                  {t("conflicts.checkShort")}
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => run("ai")}
                disabled={pending || list.length === 0}
                aria-busy={running === "ai"}
                title={list.length === 0 ? t("conflicts.nothingToAnalyze") : undefined}
              >
                {running === "ai" ? <Spinner /> : <Sparkles className="size-4 text-violet-700" aria-hidden="true" />}
                {running === "ai" ? t("ai.analyzing") : t("conflicts.analyze")}
              </Button>
            </div>
          }
        />
        <div className="space-y-3 px-5 pb-5">
          {notice && (
            <p
              role="status"
              className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-5 ${
                notice.tone === "success" ? "bg-success-50 text-success-700" : "bg-brand-50/60 text-brand-800"
              }`}
            >
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {notice.text}
            </p>
          )}
          {state.ai && list.length > 0 && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t("conflicts.aiRanked")}
            </p>
          )}

          {list.length === 0 ? (
            <EmptyState
              compact
              icon={ShieldCheck}
              title={t("conflicts.emptyTitle")}
            />
          ) : (
            <>
              <p className="text-xs text-ink-subtle">
                {t("conflicts.count", { count: list.length })}
                {highCount > 0 && <span className="text-danger-700"> · {t("conflicts.highCount", { count: highCount })}</span>}
              </p>
              <ul className="grid gap-2.5 md:grid-cols-2">
                {list.map((c) => {
                  const s = SEVERITY[c.severity];
                  return (
                    <li key={`${c.type}:${c.task_ids.join(",")}`} className={`rounded-xl border px-3.5 py-3 ${s.box}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm leading-6 text-ink">{c.message}</p>
                        <Badge tone={s.tone}>{t(`alerts.severity.${c.severity}`)}</Badge>
                      </div>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-ink-muted">
                        <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-warning-700" aria-hidden="true" />
                        {c.suggestion}
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {c.task_ids.map((id) => {
                          const title = state.titles[id];
                          if (!title) return null;
                          return (
                            <li key={id}>
                              <Link
                                href={`/dashboard/tasks?q=${encodeURIComponent(title)}`}
                                className="inline-block max-w-56 truncate rounded-md bg-surface px-2 py-0.5 text-[11px] text-brand-700 ring-1 ring-line hover:ring-brand-200"
                              >
                                {title}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Card>
    </>
  );
}

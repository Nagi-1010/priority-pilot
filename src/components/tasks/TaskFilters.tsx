"use client";

import { useT } from "@/i18n/client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import type { ProjectOption } from "@/lib/tasks/queries";
import { STATUS_LABELS, TASK_STATUSES } from "@/lib/tasks/validation";

/** Search + project/status filters and sort for «كل المهام». State lives in the URL (?q, ?project, ?status, ?sort). */
export function TaskFilters({ projects }: { projects: ProjectOption[] }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const q = params.get("q") ?? "";
  const project = params.get("project") ?? "";
  const status = params.get("status") ?? "";
  const sort = params.get("sort") === "due" ? "due" : "";
  const active = Boolean(q || project || status);

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <form
        role="search"
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
        }}
      >
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        {/* key resets the field when the top-bar search changes ?q */}
        <input
          key={q}
          name="q"
          type="search"
          defaultValue={q}
          aria-label={t("tasks.filters.search")}
          placeholder={t("tasks.filters.searchPlaceholder")}
          className="h-9 w-full rounded-lg border border-line bg-surface ps-9 pe-3 text-sm text-ink shadow-sm transition-colors outline-none placeholder:text-ink-subtle hover:border-line-strong focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
        />
      </form>
      {/* Phones: project on its own row, status + sort side by side (long English labels stay readable). */}
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="w-full sm:w-48">
          <Select
            name="project"
            aria-label={t("tasks.filters.byProject")}
            size="sm"
            value={project}
            onChange={(e) => update({ project: e.target.value })}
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
        <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
          <Select
            name="status"
            aria-label={t("tasks.filters.byStatus")}
            size="sm"
            value={status}
            onChange={(e) => update({ status: e.target.value })}
          >
            <option value="">{t("tasks.filters.allStatuses")}</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABELS[s])}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
          <Select
            name="sort"
            aria-label={t("tasks.filters.sort")}
            size="sm"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            <option value="">{t("tasks.filters.sortPriority")}</option>
            <option value="due">{t("tasks.filters.sortDue")}</option>
          </Select>
        </div>
        {pending ? (
          <span className="grid size-9 place-items-center text-ink-subtle">
            <Spinner />
          </span>
        ) : (
          active && (
            <button
              type="button"
              onClick={() => update({ q: "", project: "", status: "" })}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <X className="size-3.5" aria-hidden="true" />
              {t("tasks.filters.clear")}
            </button>
          )
        )}
      </div>
    </div>
  );
}

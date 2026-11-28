"use client";

import { useT } from "@/i18n/client";
import { Skeleton } from "@/components/ui/Skeleton";

/** Loading skeletons, one per page. Used by each page's <Suspense> and its loading.tsx. */

function HeaderSkeleton({ action = false }: { action?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-72 max-w-[70vw]" />
      </div>
      {action && <Skeleton className="h-9 w-28 rounded-lg" />}
    </div>
  );
}

export function TasksSkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.tasks")}>
      <HeaderSkeleton action />
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="space-y-px overflow-hidden rounded-xl border border-line">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}

export function ProjectsGridSkeleton() {
  const t = useT();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={t("loading.projects")}>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-52 rounded-xl" />
      ))}
    </div>
  );
}

export function ProjectsPageSkeleton() {
  return (
    <div className="space-y-5">
      <HeaderSkeleton action />
      <ProjectsGridSkeleton />
    </div>
  );
}

export function PrioritiesSkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.priorities")}>
      <HeaderSkeleton />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

export function AlertsSkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.alerts")}>
      <HeaderSkeleton />
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="mb-3 h-4 w-28" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** For the «قريبًا» placeholder pages. */
export function PlaceholderSkeleton() {
  const t = useT();
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-12 sm:py-20" aria-busy="true" aria-label={t("loading.generic")}>
      <Skeleton className="size-16 rounded-xl" />
      <Skeleton className="mt-6 h-5 w-14 rounded-md" />
      <Skeleton className="mt-3 h-7 w-40" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
    </div>
  );
}

export function TodaySkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.today")}>
      <HeaderSkeleton />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}

export function SettingsSkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.settings")}>
      <HeaderSkeleton />
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  );
}

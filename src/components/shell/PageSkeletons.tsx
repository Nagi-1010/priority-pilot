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
  return (
    <div className="space-y-5" aria-busy="true" aria-label="جارٍ تحميل المهام">
      <HeaderSkeleton action />
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="space-y-px overflow-hidden rounded-2xl border border-line">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}

export function ProjectsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="جارٍ تحميل المشاريع">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-52 rounded-2xl" />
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
  return (
    <div className="space-y-6" aria-busy="true" aria-label="جارٍ تحميل الأولويات">
      <HeaderSkeleton />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

export function AlertsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="جارٍ تحميل التنبيهات">
      <HeaderSkeleton />
      <Skeleton className="h-14 w-full rounded-2xl" />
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
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-12 sm:py-20" aria-busy="true" aria-label="جارٍ التحميل">
      <Skeleton className="size-16 rounded-2xl" />
      <Skeleton className="mt-6 h-5 w-14 rounded-md" />
      <Skeleton className="mt-3 h-7 w-40" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
    </div>
  );
}

export function TodaySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="جارٍ تحميل مهام اليوم">
      <HeaderSkeleton />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="جارٍ تحميل الإعدادات">
      <HeaderSkeleton />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

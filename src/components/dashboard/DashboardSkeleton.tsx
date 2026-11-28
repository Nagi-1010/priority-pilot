"use client";

import { useT } from "@/i18n/client";
import { Skeleton } from "@/components/ui/Skeleton";

function PanelSkeleton({ rows = 4, className = "" }: { rows?: number; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-5 shadow-card ${className}`}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="mt-5 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/** Mirrors the dashboard grid so the page doesn't jump when data arrives. */
export function DashboardSkeleton() {
  const t = useT();
  return (
    <div className="space-y-8" aria-busy="true" aria-label={t("loading.dashboard")}>
      <div className="space-y-2.5">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-8 w-14" />
            <Skeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Skeleton className="h-56 rounded-xl lg:col-span-2" />
        <PanelSkeleton rows={2} />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <PanelSkeleton rows={4} className="lg:col-span-2" />
        <PanelSkeleton rows={3} />
      </div>
    </div>
  );
}

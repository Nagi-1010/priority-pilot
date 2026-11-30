import { Suspense } from "react";
import { HabitBoard } from "@/components/habits/HabitBoard";
import { TasksSkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { getT, pageTitle } from "@/i18n/server";
import { getHabitsData } from "@/lib/habits/queries";

export const generateMetadata = pageTitle("nav.habits");

/** «العادات»: Notion-style weekly grid with 🔥 streak and weekly commitment. */
export default function HabitsPage() {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TasksSkeleton />}>
        <HabitsContent />
      </Suspense>
    </div>
  );
}

async function HabitsContent() {
  const [t, { today, habits, logs, loadError }] = await Promise.all([getT(), getHabitsData()]);
  return (
    <>
      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
      <HabitBoard habits={habits} logs={logs} today={today} />
    </>
  );
}

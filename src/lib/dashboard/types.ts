import type { TaskStatus } from "@/components/ui/StatusBadge";
import type { PriorityResult } from "@/lib/priority/score";

/** The task columns the dashboard reads (see supabase/migrations). */
export type DashboardTask = {
  id: string;
  title: string;
  impact: number;
  effort: number;
  status: TaskStatus;
  due_date: string | null;
  project_id: string | null;
  assignee_name: string | null;
  blocks_others: boolean;
  updated_at: string;
};

/** A task with its computed priority. `blocked` = waits on a not-done dependency. */
export type ScoredTask = DashboardTask & { priority: PriorityResult; blocked: boolean };

export type DashboardProject = {
  id: string;
  name: string;
  goal: string | null;
  delivery_date: string | null;
};

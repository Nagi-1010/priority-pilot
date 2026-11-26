// Pure validators for projects and tasks, shared by the client forms and the server actions.
// Each returns a map of field → Arabic error message (empty when valid).

import type { FieldErrors } from "@/lib/auth/validation";
import type { TaskStatus } from "@/components/ui/StatusBadge";

export type ProjectField = "name" | "goal" | "deliveryDate";
export type TaskField =
  | "title"
  | "description"
  | "projectId"
  | "assigneeName"
  | "impact"
  | "effort"
  | "dueDate"
  | "status"
  | "dependsOn";

export const TASK_STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (v: string) => UUID_PATTERN.test(v);
export const isTaskStatus = (v: string): v is TaskStatus => (TASK_STATUSES as string[]).includes(v);

function isValidDate(v: string) {
  if (!DATE_PATTERN.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// ── Projects ────────────────────────────────────────────────────────────────

export type ProjectInput = { id: string; name: string; goal: string; deliveryDate: string };

export function readProjectForm(formData: FormData): ProjectInput {
  return {
    id: clean(formData.get("id")),
    name: clean(formData.get("name")).replace(/\s+/g, " "),
    goal: clean(formData.get("goal")),
    deliveryDate: clean(formData.get("deliveryDate")),
  };
}

export function validateProject(v: ProjectInput) {
  const errors: FieldErrors<ProjectField> = {};
  if (!v.name) errors.name = "يرجى إدخال اسم المشروع.";
  else if (v.name.length > 120) errors.name = "اسم المشروع طويل جدًا (120 حرفًا كحد أقصى).";
  if (v.goal.length > 500) errors.goal = "الهدف طويل جدًا (500 حرف كحد أقصى).";
  if (v.deliveryDate && !isValidDate(v.deliveryDate)) errors.deliveryDate = "تاريخ التسليم غير صحيح.";
  return errors;
}

// ── Tasks ───────────────────────────────────────────────────────────────────

export type TaskInput = {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeName: string;
  impact: number;
  effort: number;
  dueDate: string;
  status: string;
  blocksOthers: boolean;
  dependsOn: string[];
};

export function readTaskForm(formData: FormData): TaskInput {
  const id = clean(formData.get("id"));
  return {
    id,
    title: clean(formData.get("title")).replace(/\s+/g, " "),
    description: clean(formData.get("description")),
    projectId: clean(formData.get("projectId")),
    assigneeName: clean(formData.get("assigneeName")).replace(/\s+/g, " "),
    impact: Number(clean(formData.get("impact")) || NaN),
    effort: Number(clean(formData.get("effort")) || NaN),
    dueDate: clean(formData.get("dueDate")),
    status: clean(formData.get("status")) || "todo",
    blocksOthers: formData.get("blocksOthers") === "on",
    dependsOn: [...new Set(formData.getAll("dependsOn").map((d) => clean(d)))].filter((d) => d && d !== id),
  };
}

const isScale = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;

export function validateTask(v: TaskInput) {
  const errors: FieldErrors<TaskField> = {};
  if (!v.title) errors.title = "يرجى إدخال عنوان المهمة.";
  else if (v.title.length > 200) errors.title = "العنوان طويل جدًا (200 حرف كحد أقصى).";
  if (v.description.length > 2000) errors.description = "الوصف طويل جدًا (2000 حرف كحد أقصى).";
  if (v.projectId && !isUuid(v.projectId)) errors.projectId = "المشروع المحدد غير صالح.";
  if (v.assigneeName.length > 80) errors.assigneeName = "اسم المسؤول طويل جدًا.";
  if (!isScale(v.impact)) errors.impact = "اختر الأثر من 1 إلى 5.";
  if (!isScale(v.effort)) errors.effort = "اختر الجهد من 1 إلى 5.";
  if (v.dueDate && !isValidDate(v.dueDate)) errors.dueDate = "تاريخ الاستحقاق غير صحيح.";
  if (!isTaskStatus(v.status)) errors.status = "الحالة غير صالحة.";
  if (v.dependsOn.some((d) => !isUuid(d))) errors.dependsOn = "إحدى التبعيات غير صالحة.";
  return errors;
}

// ── Labels ──────────────────────────────────────────────────────────────────

export const IMPACT_LABELS = ["منخفض جدًا", "منخفض", "متوسط", "عالٍ", "حرج"] as const;
export const EFFORT_LABELS = ["سهل جدًا", "سهل", "متوسط", "كبير", "كبير جدًا"] as const;
export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "للتنفيذ",
  in_progress: "قيد التنفيذ",
  done: "منجزة",
};

import { addDays } from "@/lib/dashboard/dates";
import type { TaskStatus } from "@/components/ui/StatusBadge";

/**
 * Demo data for محمد عبدالله: one tech/ops delivery project with varied tasks.
 * Dates are relative to "today" so the demo always shows overdue, today and this-week items.
 */

type SeedTask = {
  key: string;
  title: string;
  description: string;
  assignee_name: string;
  impact: number;
  effort: number;
  /** Days from today; negative = overdue. */
  due: number;
  status: TaskStatus;
  blocks_others?: boolean;
  dependsOn?: string[];
};

export const SEED_PROJECT = {
  name: "إطلاق منصة الخدمات الرقمية",
  goal: "نقل خدمات العملاء إلى منصة رقمية موحّدة وإطلاقها للجمهور قبل نهاية الربع.",
  deliveryInDays: 21,
};

const SEED_TASKS: SeedTask[] = [
  {
    key: "migrate",
    title: "ترحيل قاعدة البيانات إلى الخادم الجديد",
    description: "نقل بيانات العملاء من النظام القديم مع التحقق من سلامتها.",
    assignee_name: "خالد العتيبي",
    impact: 5,
    effort: 4,
    due: -2,
    status: "in_progress",
    blocks_others: true,
  },
  {
    key: "contract",
    title: "توقيع عقد خدمة الاستضافة السحابية",
    description: "مراجعة البنود مع الإدارة القانونية وإرسال النسخة النهائية.",
    assignee_name: "محمد عبدالله",
    impact: 4,
    effort: 2,
    due: -1,
    status: "todo",
    blocks_others: true,
  },
  {
    key: "uat",
    title: "مراجعة نتائج اختبار قبول المستخدم",
    description: "جمع ملاحظات فريق العمليات وتصنيفها حسب الأولوية.",
    assignee_name: "سارة القحطاني",
    impact: 4,
    effort: 2,
    due: 0,
    status: "todo",
  },
  {
    key: "status",
    title: "إعداد تقرير الحالة الأسبوعي للإدارة",
    description: "ملخص التقدّم والمخاطر والقرارات المطلوبة.",
    assignee_name: "محمد عبدالله",
    impact: 3,
    effort: 1,
    due: 0,
    status: "todo",
  },
  {
    key: "perf",
    title: "اختبار الأداء تحت الضغط",
    description: "محاكاة 5,000 مستخدم متزامن على بيئة ما قبل الإنتاج.",
    assignee_name: "خالد العتيبي",
    impact: 5,
    effort: 3,
    due: 2,
    status: "todo",
    dependsOn: ["migrate"],
  },
  {
    key: "training",
    title: "تدريب فريق الدعم على المنصة الجديدة",
    description: "ورشتا عمل لفريق الدعم الفني مع دليل مختصر.",
    assignee_name: "نورة الشهري",
    impact: 3,
    effort: 3,
    due: 4,
    status: "todo",
  },
  {
    key: "security",
    title: "تدقيق الصلاحيات والأمن قبل الإطلاق",
    description: "مراجعة أدوار المستخدمين وسياسات الوصول وسجلات التدقيق.",
    assignee_name: "فهد الدوسري",
    impact: 5,
    effort: 3,
    due: 5,
    status: "todo",
    dependsOn: ["migrate", "contract"],
  },
  {
    key: "launch",
    title: "خطة الإطلاق والتواصل مع العملاء",
    description: "جدول الإطلاق والرسائل التعريفية لقنوات التواصل.",
    assignee_name: "سارة القحطاني",
    impact: 4,
    effort: 2,
    due: 10,
    status: "todo",
    dependsOn: ["perf"],
  },
  {
    key: "docs",
    title: "تحديث دليل الإجراءات التشغيلية",
    description: "",
    assignee_name: "نورة الشهري",
    impact: 2,
    effort: 2,
    due: 14,
    status: "todo",
  },
  {
    key: "kickoff",
    title: "اجتماع انطلاق المشروع مع أصحاب المصلحة",
    description: "تم الاتفاق على النطاق والجدول الزمني.",
    assignee_name: "محمد عبدالله",
    impact: 3,
    effort: 1,
    due: -6,
    status: "done",
  },
];

export function buildSeed(today: string) {
  return {
    project: {
      name: SEED_PROJECT.name,
      goal: SEED_PROJECT.goal,
      delivery_date: addDays(today, SEED_PROJECT.deliveryInDays),
    },
    tasks: SEED_TASKS.map((t) => ({
      key: t.key,
      row: {
        title: t.title,
        description: t.description || null,
        assignee_name: t.assignee_name,
        impact: t.impact,
        effort: t.effort,
        due_date: addDays(today, t.due),
        status: t.status,
        blocks_others: t.blocks_others ?? false,
      },
      dependsOn: t.dependsOn ?? [],
    })),
  };
}

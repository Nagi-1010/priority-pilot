import type { Metadata } from "next";
import { Suspense } from "react";
import { Calculator, GitMerge, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { AI_MODEL } from "@/lib/ai/client";
import { getCurrentUser } from "@/lib/auth/user";
import { DAY_CAPACITY_HOURS, EFFORT_HOURS, hoursLabel } from "@/lib/priority/conflicts";
import {
  BLOCKS_OTHERS_BONUS,
  EFFORT_WEIGHT,
  IMPACT_WEIGHT,
  LEVEL_THRESHOLDS,
  OPEN_DEPENDENCY_PENALTY,
  URGENCY_POINTS,
} from "@/lib/priority/score";

export const metadata: Metadata = { title: "الإعدادات" };

/** Every number below is read from the scoring/conflict constants, so this page can't drift from the code. */
const FACTORS = [
  {
    name: "الأثر على المشروع",
    points: IMPACT_WEIGHT,
    rule: `من 0 (أثر 1 من 5) إلى ${IMPACT_WEIGHT} (أثر 5 من 5)`,
  },
  {
    name: "الإلحاح (الموعد النهائي)",
    points: URGENCY_POINTS.overdue,
    rule: `متأخرة ${URGENCY_POINTS.overdue} · اليوم ${URGENCY_POINTS.today} · خلال 7 أيام ${URGENCY_POINTS.week} · لاحقًا ${URGENCY_POINTS.later} · بلا موعد ${URGENCY_POINTS.none}`,
  },
  {
    name: "تعطّل مهام أخرى",
    points: BLOCKS_OTHERS_BONUS,
    rule: `+${BLOCKS_OTHERS_BONUS} إذا كانت مهام أخرى تنتظرها`,
  },
  {
    name: "الجهد المطلوب",
    points: EFFORT_WEIGHT,
    rule: `جهد أقل = إنجاز أسرع: من ${EFFORT_WEIGHT} (جهد 1) إلى 0 (جهد 5)`,
  },
];

const LEVELS = [
  { level: "حرجة", range: `${LEVEL_THRESHOLDS.critical} فأكثر` },
  { level: "عالية", range: `${LEVEL_THRESHOLDS.high}–${LEVEL_THRESHOLDS.critical - 1}` },
  { level: "متوسطة", range: `${LEVEL_THRESHOLDS.medium}–${LEVEL_THRESHOLDS.high - 1}` },
  { level: "منخفضة", range: `أقل من ${LEVEL_THRESHOLDS.medium}` },
] as const;

const CONFLICT_RULES = [
  "مهمة موعدها قبل موعد مهمة تعتمد عليها.",
  "تبعية دائرية: مهام ينتظر بعضها بعضًا.",
  `يوم مزدحم: جهد المهام المفتوحة فيه يتجاوز ${hoursLabel(DAY_CAPACITY_HOURS)} (الجهد 1–5 ≈ ${EFFORT_HOURS.join("/")} ساعات).`,
  "مهمة أثرها 4 أو 5 بلا موعد نهائي.",
  "مهمة متأخرة تعطّل مهام أخرى.",
];

export default function SettingsPage() {
  return (
    <div className="animate-fade-in space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">الإعدادات</h1>
        <p className="mt-1 text-sm text-ink-muted">
          حسابك، والقواعد الواضحة التي يُرتَّب بها كل شيء. الترتيب بقواعد ثابتة، والذكاء الاصطناعي يشرح ويكشف.
        </p>
      </header>

      <Suspense fallback={<Skeleton className="h-28 w-full rounded-2xl" />}>
        <AccountCard />
      </Suspense>

      <Card aria-labelledby="rules-heading">
        <CardHeader
          id="rules-heading"
          icon={Calculator}
          title="كيف نحسب درجة الأولوية؟"
          description="درجة من 0 إلى 100 تُحسب على الخادم في كل مرة تفتح فيها الصفحة. نفس المدخلات تعطي نفس الدرجة دائمًا."
        />
        <ul className="divide-y divide-line border-t border-line">
          {FACTORS.map((f) => (
            <li key={f.name} className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_4rem] sm:items-center">
              <span className="text-sm font-medium text-ink">{f.name}</span>
              <div className="min-w-0">
                <div className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-line ring-inset">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${f.points}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-ink-subtle">{f.rule}</p>
              </div>
              <span className="tabular text-sm font-semibold text-brand-700 sm:text-end">حتى {f.points}</span>
            </li>
          ))}
          <li className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_4rem] sm:items-center">
            <span className="text-sm font-medium text-ink">تنتظر مهمة لم تُنجز</span>
            <p className="text-xs text-ink-subtle">تُخصم إذا كانت المهمة تعتمد على مهمة مفتوحة، فلا تتصدّر ما لا يمكن البدء به.</p>
            <span dir="ltr" className="tabular text-sm font-semibold text-danger-600 sm:text-start">−{OPEN_DEPENDENCY_PENALTY}</span>
          </li>
        </ul>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-4">
          <span className="text-xs font-medium text-ink-muted">المستويات:</span>
          {LEVELS.map((l) => (
            <span key={l.level} className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <PriorityBadge level={l.level} />
              <span className="tabular">{l.range}</span>
            </span>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card aria-labelledby="conflict-rules-heading">
          <CardHeader
            id="conflict-rules-heading"
            icon={GitMerge}
            title="قواعد كشف التعارضات"
            description="خمس قواعد تُفحص تلقائيًا بلا ذكاء اصطناعي."
          />
          <ol className="space-y-2 px-5 pb-5">
            {CONFLICT_RULES.map((r, i) => (
              <li key={r} className="flex items-start gap-2.5 text-sm text-ink-muted">
                <span className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-canvas text-[11px] font-semibold text-ink-subtle ring-1 ring-line">
                  {i + 1}
                </span>
                {r}
              </li>
            ))}
          </ol>
        </Card>

        <Card aria-labelledby="ai-heading">
          <CardHeader
            id="ai-heading"
            icon={Sparkles}
            title="دور الذكاء الاصطناعي (Claude)"
            description="يشرح ويكشف، ولا يغيّر الترتيب."
            action={
              process.env.ANTHROPIC_API_KEY ? <Badge tone="success" dot>مفعّل</Badge> : <Badge tone="neutral">غير مفعّل</Badge>
            }
          />
          <ul className="space-y-2.5 px-5 pb-5 text-sm text-ink-muted">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-violet-500" aria-hidden="true" />
              يشرح «لماذا هذه المهمة أولًا؟» بلغة بسيطة، ويرتّب التعارضات مع اقتراح عملي لكل منها.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success-600" aria-hidden="true" />
              لا يُستدعى إلا حين تضغط الزر، ويُرسَل إليه الحد الأدنى: مهمة واحدة وأسباب درجتها، أو قائمة التعارضات فقط.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success-600" aria-hidden="true" />
              إذا تعذّر الوصول إليه يبقى الترتيب والتعارضات كما هي، لأنها لا تعتمد عليه.
            </li>
          </ul>
          <p dir="ltr" className="border-t border-line px-5 py-3 text-end text-xs text-ink-subtle">
            {AI_MODEL}
          </p>
        </Card>
      </div>
    </div>
  );
}

async function AccountCard() {
  const user = await getCurrentUser();
  return (
    <Card aria-labelledby="account-heading">
      <CardHeader id="account-heading" icon={UserRound} title="الحساب" />
      <div className="flex items-center gap-3 px-5 pb-5">
        <Avatar name={user.name} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p dir="ltr" className="truncate text-start text-xs text-ink-subtle">
            {user.email}
          </p>
        </div>
        <span className="ms-auto text-xs text-ink-subtle">المنطقة الزمنية: الرياض</span>
      </div>
    </Card>
  );
}

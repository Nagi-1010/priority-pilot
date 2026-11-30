import { Suspense } from "react";
import { Calculator, GitMerge, Languages, Palette, ShieldCheck, Sparkles, UserRound, BellRing } from "lucide-react";
import { LanguageChoice } from "@/components/shell/LanguageToggle";
import { ThemeChoice } from "@/components/shell/ThemeToggle";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EnableNotifications } from "@/components/todos/EnableNotifications";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { getT, pageTitle } from "@/i18n/server";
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

export const generateMetadata = pageTitle("nav.settings");

/** Every number below is read from the scoring/conflict constants, so this page can't drift from the code. */
const FACTORS = [
  { key: "impact", points: IMPACT_WEIGHT, values: { max: IMPACT_WEIGHT } },
  { key: "urgency", points: URGENCY_POINTS.overdue, values: { ...URGENCY_POINTS } },
  { key: "blocks", points: BLOCKS_OTHERS_BONUS, values: { bonus: BLOCKS_OTHERS_BONUS } },
  { key: "effort", points: EFFORT_WEIGHT, values: { max: EFFORT_WEIGHT } },
] as const;

const LEVELS = [
  { level: "critical", range: `${LEVEL_THRESHOLDS.critical}+` },
  { level: "high", range: `${LEVEL_THRESHOLDS.high}–${LEVEL_THRESHOLDS.critical - 1}` },
  { level: "medium", range: `${LEVEL_THRESHOLDS.medium}–${LEVEL_THRESHOLDS.high - 1}` },
  { level: "low", range: `< ${LEVEL_THRESHOLDS.medium}` },
] as const;

const CONFLICT_RULES = ["order", "circular", "overloaded", "deadline", "blocker"] as const;

export default async function SettingsPage() {
  const t = await getT();
  return (
    <div className="animate-fade-in space-y-8">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.settings")}</h1>
      </header>

      <Suspense fallback={<Skeleton className="h-28 w-full rounded-xl" />}>
        <AccountCard />
      </Suspense>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card aria-labelledby="appearance-heading">
          <CardHeader id="appearance-heading" icon={Palette} title={t("theme.label")} />
          <div className="px-5 pb-5">
            <ThemeChoice />
          </div>
        </Card>
        <Card aria-labelledby="language-heading">
          <CardHeader id="language-heading" icon={Languages} title={t("language.label")} />
          <div className="px-5 pb-5">
            <LanguageChoice />
          </div>
        </Card>
      </div>

      <Card aria-labelledby="notifications-heading">
        <CardHeader id="notifications-heading" icon={BellRing} title={t("todos.notifications.title")} />
        <div className="space-y-3 px-5 pb-5">
          <p className="text-sm leading-6 text-ink-muted">{t("todos.notifications.hint")}</p>
          <EnableNotifications />
        </div>
      </Card>

      <Card aria-labelledby="rules-heading">
        <CardHeader
          id="rules-heading"
          icon={Calculator}
          title={t("settings.score.title")}
          description={t("settings.score.description")}
        />
        <ul className="divide-y divide-line border-t border-line">
          {FACTORS.map((f) => (
            <li key={f.key} className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_4rem] sm:items-center">
              <span className="text-sm font-medium text-ink">{t(`settings.score.factors.${f.key}.name`)}</span>
              <div className="min-w-0">
                <div className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-line ring-inset">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${f.points}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-ink-subtle">{t(`settings.score.factors.${f.key}.rule`, f.values)}</p>
              </div>
              <span className="tabular text-sm font-semibold text-brand-700 sm:text-end">
                {t("settings.score.upTo", { points: f.points })}
              </span>
            </li>
          ))}
          <li className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_4rem] sm:items-center">
            <span className="text-sm font-medium text-ink">{t("settings.score.penalty.name")}</span>
            <p className="text-xs text-ink-subtle">{t("settings.score.penalty.rule")}</p>
            <span dir="ltr" className="tabular text-sm font-semibold text-danger-700 sm:text-end">
              −{OPEN_DEPENDENCY_PENALTY}
            </span>
          </li>
        </ul>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-4">
          <span className="text-xs font-medium text-ink-muted">{t("settings.score.levels")}</span>
          {LEVELS.map((l) => (
            <span key={l.level} className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <PriorityBadge level={l.level} />
              <span dir="ltr" className="tabular">
                {l.range}
              </span>
            </span>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card aria-labelledby="conflict-rules-heading">
          <CardHeader id="conflict-rules-heading" icon={GitMerge} title={t("settings.conflicts.title")} />
          <ol className="space-y-2 px-5 pb-5">
            {CONFLICT_RULES.map((r, i) => (
              <li key={r} className="flex items-start gap-2.5 text-sm text-ink-muted">
                <span className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-canvas text-[11px] font-semibold text-ink-subtle ring-1 ring-line">
                  {i + 1}
                </span>
                {t(`settings.conflicts.rules.${r}`, {
                  capacity: hoursLabel(DAY_CAPACITY_HOURS),
                  hours: EFFORT_HOURS.join("/"),
                })}
              </li>
            ))}
          </ol>
        </Card>

        <Card aria-labelledby="ai-heading">
          <CardHeader
            id="ai-heading"
            icon={Sparkles}
            title={t("settings.ai.title")}
            action={
              process.env.ANTHROPIC_API_KEY ? (
                <Badge tone="success" dot>
                  {t("ai.enabled")}
                </Badge>
              ) : (
                <Badge tone="neutral">{t("ai.disabled")}</Badge>
              )
            }
          />
          <ul className="space-y-2.5 px-5 pb-5 text-sm text-ink-muted">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-violet-500" aria-hidden="true" />
              {t("settings.ai.explains")}
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success-700" aria-hidden="true" />
              {t("settings.ai.minimal")}
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success-700" aria-hidden="true" />
              {t("settings.ai.fallback")}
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
  const [t, user] = await Promise.all([getT(), getCurrentUser()]);
  return (
    <Card aria-labelledby="account-heading">
      <CardHeader id="account-heading" icon={UserRound} title={t("settings.account")} />
      <div className="flex items-center gap-3 px-5 pb-5">
        <Avatar name={user.name} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p dir="ltr" className="truncate text-start text-xs text-ink-subtle">
            {user.email}
          </p>
        </div>
        <span className="ms-auto hidden shrink-0 text-xs text-ink-subtle sm:block">{t("settings.timeZone")}</span>
      </div>
    </Card>
  );
}

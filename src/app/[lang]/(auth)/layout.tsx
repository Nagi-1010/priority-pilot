import { getT } from "@/i18n/server";
import { LanguageToggle } from "@/components/shell/LanguageToggle";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpDown, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { PriorityBadge } from "@/components/ui/PriorityBadge";

const BENEFITS = [
  { icon: ArrowUpDown, key: "ranking" },
  { icon: Sparkles, key: "explain" },
  { icon: ShieldCheck, key: "conflicts" },
] as const;

// Illustrative preview only (decorative, hidden from assistive tech).
const PREVIEW = [
  { key: "1", level: "critical" },
  { key: "2", level: "high" },
  { key: "3", level: "medium" },
] as const;

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getT();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Form side (right in RTL) */}
      <div className="flex flex-col px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between gap-3 lg:ms-2">
          <Link href="/" className="w-fit rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</main>
        <p className="text-center text-xs text-ink-subtle">© 2026 {t("app.name")}</p>
      </div>

      {/* Brand panel (left in RTL) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-bl from-brand-600 via-brand-700 to-brand-900 dark:via-brand-600 dark:to-violet-600 text-on-brand lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 -start-40 size-[32rem] rounded-full border border-on-brand/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 -start-20 size-80 rounded-full border border-on-brand/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -end-20 size-96 rounded-full bg-violet-500/30 blur-3xl" />

        <div className="relative max-w-lg">
          <h2 className="text-3xl leading-[1.35] font-semibold tracking-tight xl:text-4xl xl:leading-[1.35]">
            {t("auth.panel.headline")}
          </h2>

          <ul className="mt-10 space-y-5">
            {BENEFITS.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-on-brand/10 ring-1 ring-on-brand/15">
                  <Icon className="size-5 text-on-brand/85" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{t(`auth.panel.benefits.${key}.title`)}</p>
                  <p className="mt-0.5 text-sm leading-6 text-on-brand/85">{t(`auth.panel.benefits.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>

          <div aria-hidden="true" className="mt-12 rounded-xl bg-on-brand/95 p-4 text-ink shadow-popover ring-1 ring-on-brand/20">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-muted">{t("auth.panel.previewTitle")}</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
                <Sparkles className="size-3" />
                {t("auth.panel.previewBadge")}
              </span>
            </div>
            <ul className="space-y-2">
              {PREVIEW.map((p, i) => (
                <li key={p.key} className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5">
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-md bg-brand-50 text-xs font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{t(`auth.panel.preview.${p.key}`)}</span>
                  <PriorityBadge level={p.level} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}

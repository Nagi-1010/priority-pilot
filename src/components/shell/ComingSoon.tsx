import { getT } from "@/i18n/server";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";

type ComingSoonProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Short bullet list of what the page will offer. */
  features?: string[];
};

/** Calm placeholder for sections that ship in a later step (no broken links). */
export async function ComingSoon({ icon: Icon, title, description, features = [] }: ComingSoonProps) {
  const t = await getT();
  return (
    <div className="mx-auto flex max-w-xl animate-fade-in flex-col items-center py-12 text-center sm:py-20">
      <div className="relative">
        <div aria-hidden="true" className="absolute -inset-6 rounded-full bg-brand-100/60 blur-2xl" />
        <span className="relative grid size-16 place-items-center rounded-xl border border-line bg-surface text-brand-700 shadow-card">
          <Icon className="size-7" aria-hidden="true" />
        </span>
      </div>

      <Badge tone="brand" className="mt-6">
        {t("common.soon")}
      </Badge>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">{description}</p>

      {features.length > 0 && (
        <ul className="mt-6 grid w-full gap-2 text-start sm:grid-cols-2">
          {features.map((f) => (
            <li
              key={f}
              className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink-muted"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
      )}

      <Link href="/dashboard" className={`${buttonClasses("secondary")} mt-8`}>
        {t("common.backToDashboard")}
        <ArrowLeft className="ltr:-scale-x-100 size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

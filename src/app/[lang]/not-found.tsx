import { getT, pageTitle } from "@/i18n/server";
import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { StatusScreen } from "@/components/shell/StatusScreen";
import { buttonClasses } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export const generateMetadata = pageTitle("notFound.title");

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <Link
        href="/dashboard"
        aria-label={`${t("app.name")} — ${t("nav.dashboard")}`}
        className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
      >
        <Logo />
      </Link>
      <StatusScreen
        icon={FileQuestion}
        code="404"
        title={t("notFound.title")}
        description={t("notFound.description")}
      >
        <Link href="/dashboard" className={buttonClasses("primary")}>
          {t("common.backToDashboard")}
          <ArrowLeft className="ltr:-scale-x-100 size-4" aria-hidden="true" />
        </Link>
      </StatusScreen>
    </main>
  );
}

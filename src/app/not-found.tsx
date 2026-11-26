import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { StatusScreen } from "@/components/shell/StatusScreen";
import { buttonClasses } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "الصفحة غير موجودة" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <Link
        href="/dashboard"
        aria-label="موجّه الأولويات — لوحة التحكم"
        className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
      >
        <Logo />
      </Link>
      <StatusScreen
        icon={FileQuestion}
        code="404"
        title="الصفحة غير موجودة"
        description="ربما تغيّر الرابط أو حُذفت الصفحة. تأكد من العنوان، أو عد إلى لوحة التحكم لمتابعة أولوياتك."
      >
        <Link href="/dashboard" className={buttonClasses("primary")}>
          العودة إلى لوحة التحكم
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </StatusScreen>
    </main>
  );
}

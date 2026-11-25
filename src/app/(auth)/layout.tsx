import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      {/* Soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-brand-50 to-transparent"
      />

      <Link href="/" className="mb-8 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200">
        <Logo />
      </Link>

      <main className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-card sm:p-10">
        {children}
      </main>

      <p className="mt-8 max-w-sm text-center text-xs leading-5 text-ink-subtle">
        رتّب مهامك حسب الأثر والموعد النهائي، ودع الذكاء الاصطناعي يشرح لك لماذا تبدأ بهذه المهمة أولًا.
      </p>
    </div>
  );
}

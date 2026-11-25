import type { Metadata } from "next";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { Logo } from "@/components/ui/Logo";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const metadata: Metadata = { title: "لوحة التحكم" };

// With Cache Components on, anything that reads the session (cookies) must sit
// behind <Suspense>. The header and empty state render instantly as a static shell.
export default function DashboardPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Suspense fallback={<GreetingSkeleton />}>
          <Greeting />
        </Suspense>

        <section className="mt-8" aria-labelledby="tasks-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="tasks-heading" className="text-sm font-semibold text-ink">
              مهام اليوم
            </h2>
          </div>
          <EmptyTasks />
        </section>
      </main>
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-end sm:block">
        <p className="text-sm font-medium leading-5 text-ink">{user.name}</p>
        <p dir="ltr" className="text-xs leading-4 text-ink-subtle">
          {user.email}
        </p>
      </div>
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700"
      >
        {user.name.charAt(0)}
      </span>
      <form action={logout}>
        <SubmitButton variant="secondary" pendingText="جارٍ الخروج…">
          تسجيل الخروج
        </SubmitButton>
      </form>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();

  return (
    <div className="space-y-1.5">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">مرحبًا، {user.name}</h1>
      <p className="text-sm text-ink-muted">هذه لوحة أولوياتك. ستظهر هنا مهامك مرتّبة حسب الأثر والموعد النهائي.</p>
    </div>
  );
}

function EmptyTasks() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" rx="2.5" />
          <path d="M9 4.5V3.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
          <path d="M9 10h6M9 14h6M9 18h3" strokeLinecap="round" />
        </svg>
      </span>
      <h3 className="mt-4 text-base font-semibold text-ink">لا توجد مهام بعد</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-ink-muted">
        قريبًا ستتمكن من إضافة مهام مشروعك، وسيرتّبها موجّه الأولويات لك ويشرح لماذا تبدأ بكل مهمة.
      </p>
      <button
        type="button"
        disabled
        className="mt-6 inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-lg bg-brand-600/50 px-4 text-sm font-medium text-white"
      >
        إضافة مهمة
        <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs">قريبًا</span>
      </button>
    </div>
  );
}

function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="hidden space-y-1.5 sm:block">
        <div className="h-3.5 w-24 animate-pulse rounded bg-line" />
        <div className="h-3 w-32 animate-pulse rounded bg-line" />
      </div>
      <div className="size-9 animate-pulse rounded-full bg-line" />
      <div className="h-10 w-28 animate-pulse rounded-lg bg-line" />
    </div>
  );
}

function GreetingSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="h-7 w-56 animate-pulse rounded bg-line" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded bg-line" />
    </div>
  );
}

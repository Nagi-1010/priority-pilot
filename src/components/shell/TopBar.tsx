import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { MobileNav } from "./MobileNav";
import { PageTitle } from "./PageTitle";
import { SearchField } from "./SearchField";
import { BellLink, NotificationBell } from "./NotificationBell";
import { UserMenu, UserMenuSkeleton } from "./UserMenu";

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <MobileNav />
        <div className="min-w-0 flex-1 md:flex-none md:basis-48 xl:basis-60">
          <PageTitle />
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <SearchField />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Task creation arrives in Step 2; "كل المهام" holds it until then. */}
          <Link href="/dashboard/tasks" className={`${buttonClasses("primary", false, "sm")} shadow-brand`}>
            <Plus className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">مهمة جديدة</span>
            <span className="sr-only sm:hidden">مهمة جديدة</span>
          </Link>
          <Suspense fallback={<BellLink />}>
            <NotificationBell />
          </Suspense>
          <div className="h-6 w-px bg-line" aria-hidden="true" />
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

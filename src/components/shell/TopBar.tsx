import { Suspense } from "react";
import { NewTaskButtonFallback } from "@/components/tasks/NewTaskButton";
import { NewTaskLauncher } from "@/components/tasks/NewTaskLauncher";
import { MobileNav } from "./MobileNav";
import { PageTitle } from "./PageTitle";
import { SearchField } from "./SearchField";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";
import { InstallAppButton } from "./InstallAppButton";
import { BellLink, NotificationBell } from "./NotificationBell";
import { UserMenu, UserMenuSkeleton } from "./UserMenu";

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md print:hidden">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <MobileNav />
        <div className="min-w-0 flex-1 md:flex-none md:basis-48 xl:basis-60">
          <PageTitle />
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <SearchField />
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <Suspense fallback={<NewTaskButtonFallback />}>
            <NewTaskLauncher />
          </Suspense>
          <InstallAppButton />
          <LanguageToggle />
          <ThemeToggle />
          <Suspense fallback={<BellLink />}>
            <NotificationBell />
          </Suspense>
          <div className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

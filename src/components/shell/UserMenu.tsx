import { getCurrentUser } from "@/lib/auth/user";
import { Skeleton } from "@/components/ui/Skeleton";
import { UserMenuDropdown } from "./UserMenuDropdown";

/** Reads the session → render inside <Suspense fallback={<UserMenuSkeleton />}>. */
export async function UserMenu() {
  const user = await getCurrentUser();
  return <UserMenuDropdown name={user.name} email={user.email} />;
}

export function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-2 ps-1" aria-hidden="true">
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="hidden h-3.5 w-20 xl:block" />
    </div>
  );
}

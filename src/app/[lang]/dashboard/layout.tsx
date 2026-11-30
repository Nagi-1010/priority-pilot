import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { ReminderWatcher } from "@/components/todos/ReminderWatcher";

// Static shell: the sidebar and top bar prerender instantly. Only the user menu
// and the bell (which read the session) stream in behind their own <Suspense>.
export default function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <ReminderWatcher />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  FileText,
  FolderKanban,
  ListTodo,
  MessagesSquare,
  Paperclip,
  Share2,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import { deadlineBadge } from "@/components/dashboard/ProjectProgress";
import { MembersPanel } from "@/components/sharing/MembersPanel";
import { PeopleStack } from "@/components/sharing/PeopleStack";
import { ProjectChat } from "@/components/sharing/ProjectChat";
import { ProjectFiles } from "@/components/sharing/ProjectFiles";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { TaskList } from "@/components/tasks/TaskList";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { iconButtonClasses } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT, pageTitle } from "@/i18n/server";
import { daysBetween } from "@/lib/dashboard/dates";
import {
  getProjectAccess,
  getProjectFiles,
  getProjectInvites,
  getProjectMessages,
  getProjectPeople,
  getUnreadChats,
} from "@/lib/sharing/queries";
import { can, isProjectTab, projectHref, PROJECT_TABS, ROLE_LABELS, type ProjectTab } from "@/lib/sharing/roles";
import { getTasksPage } from "@/lib/tasks/queries";
import { isUuid } from "@/lib/tasks/validation";

export const generateMetadata = pageTitle("nav.projects");

const TAB_ICONS: Record<ProjectTab, LucideIcon> = {
  tasks: ListTodo,
  chat: MessagesSquare,
  files: Paperclip,
  members: Users,
};

type Props = PageProps<"/[lang]/dashboard/projects/view">;

/** A project with tabs (?project=<id>&tab=tasks|chat|files|members), for its owner and its members. */
export default function ProjectViewPage({ searchParams }: Props) {
  return (
    <div className="animate-fade-in space-y-6">
      <Suspense fallback={<TodaySkeleton />}>
        <ProjectView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProjectView({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const id = one(sp.project);
  const rawTab = one(sp.tab);
  const tab: ProjectTab = isProjectTab(rawTab) ? rawTab : "tasks";
  if (!isUuid(id)) notFound();

  const [t, access] = await Promise.all([getT(), getProjectAccess(id)]);
  if (!access) notFound();
  const { project, role, userId } = access;

  const [people, page, unread] = await Promise.all([
    getProjectPeople([id]),
    getTasksPage({ q: "", project: id, status: "", sort: "priority" }, id),
    getUnreadChats(),
  ]);
  const shared = people.length > 1;
  const total = page.tasks.length;
  const done = page.tasks.filter((task) => task.status === "done").length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const daysLeft = project.delivery_date ? daysBetween(page.today, project.delivery_date) : null;
  const deadline = deadlineBadge(daysLeft, total > 0 && percent === 100);
  const unreadHere = unread.find((u) => u.project_id === id)?.unread ?? 0;
  const counts: Partial<Record<ProjectTab, number>> = { tasks: total, members: people.length };

  return (
    <>
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
        {t("nav.projects")}
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <FolderKanban className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-2">
            <h1 dir="auto" className="auto-dir text-xl font-semibold tracking-tight text-ink">
              {project.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              {shared && (
                <Badge tone="brand">
                  <Share2 className="size-3" aria-hidden="true" />
                  {t("sharing.shared")}
                </Badge>
              )}
              {role !== "owner" && <Badge tone="neutral">{t("sharing.yourRole", { role: t(ROLE_LABELS[role]) })}</Badge>}
              {deadline && <Badge tone={deadline.tone}>{t(deadline.label)}</Badge>}
              {shared && <PeopleStack names={people.map((p) => p.name)} label={t("sharing.members.count", { count: people.length })} />}
            </div>
            {project.goal && (
              <p className="flex gap-1.5 text-sm text-ink-muted">
                <Target className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <span>{project.goal}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {role === "owner" && (
            <Link
              href={`/dashboard/projects/report?project=${id}`}
              className={`${iconButtonClasses} border border-line bg-surface`}
              aria-label={t("report.open", { name: project.name })}
              title={t("report.title")}
            >
              <FileText className="size-4" aria-hidden="true" />
            </Link>
          )}
          {can(role, "manage") && (
            <Link href={projectHref(id, "members")} className={buttonClasses("secondary", false, "sm")}>
              <Share2 className="size-4" aria-hidden="true" />
              {t("sharing.share")}
            </Link>
          )}
          {tab === "tasks" && can(role, "editTasks") && (
            <NewTaskButton
              options={{
                projects: [{ id, name: project.name }],
                tasks: page.tasks.map((task) => ({ id: task.id, title: task.title, project_id: task.project_id })),
                lockedProjectId: id,
                assignees: people.map((p) => p.name),
              }}
              defaultProjectId={id}
            />
          )}
        </div>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden="true" />
            {project.delivery_date
              ? t("projects.delivery", { date: { date: project.delivery_date, format: "short" } })
              : t("projects.noDelivery")}
          </span>
          <span className="flex items-center gap-1.5 text-ink-muted">
            {total ? t("projects.doneOf", { done, total }) : t("projects.noTasks")}
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="tabular font-semibold text-ink">
              {percent}%
            </span>
          </span>
        </div>
        <ProgressBar
          value={percent}
          tone={percent === 100 ? "success" : "brand"}
          label={t("projects.progressOf", { name: project.name })}
        />
      </div>

      <nav aria-label={project.name} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line">
        {PROJECT_TABS.map((key) => {
          const Icon = TAB_ICONS[key];
          const active = key === tab;
          const count = key === "chat" ? unreadHere : counts[key];
          return (
            <Link
              key={key}
              href={projectHref(id, key)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "border-brand-600 text-brand-700" : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {t(`sharing.tabs.${key}`)}
              {count ? (
                <span
                  className={`tabular rounded-full px-1.5 text-xs ${
                    key === "chat" && !active
                      ? "bg-danger-600 text-on-brand"
                      : active
                        ? "bg-brand-50 text-brand-700"
                        : "bg-canvas text-ink-subtle"
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {page.loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      {tab === "tasks" && <TasksTab id={id} role={role} page={page} names={people.map((p) => p.name)} projectName={project.name} />}
      {tab === "chat" && <ChatTab id={id} role={role} userId={userId} people={people} />}
      {tab === "files" && <FilesTab id={id} role={role} userId={userId} people={people} />}
      {tab === "members" && <MembersTab id={id} role={role} userId={userId} people={people} projectName={project.name} />}
    </>
  );
}

type Role = NonNullable<Awaited<ReturnType<typeof getProjectAccess>>>["role"];
type Page = Awaited<ReturnType<typeof getTasksPage>>;

async function TasksTab({
  id,
  role,
  page,
  names,
  projectName,
}: {
  id: string;
  role: Role;
  page: Page;
  names: string[];
  projectName: string;
}) {
  const t = await getT();
  const editable = can(role, "editTasks");
  const options = {
    projects: [{ id, name: projectName }],
    tasks: page.tasks.map((task) => ({ id: task.id, title: task.title, project_id: task.project_id })),
    lockedProjectId: id,
    assignees: names,
  };
  return (
    <div className="space-y-4">
      {!editable && <p className="text-xs text-ink-muted">{t("sharing.readOnlyTasks")}</p>}
      {page.tasks.length === 0 ? (
        <EmptyState icon={ListTodo} title={t("projects.noTasks")} />
      ) : (
        <TaskList
          tasks={page.tasks}
          today={page.today}
          projectNames={new Map([[id, projectName]])}
          options={options}
          readOnly={!editable}
        />
      )}
    </div>
  );
}

async function ChatTab({ id, role, userId, people }: { id: string; role: Role; userId: string; people: Awaited<ReturnType<typeof getProjectPeople>> }) {
  const messages = await getProjectMessages(id);
  return <ProjectChat projectId={id} role={role} userId={userId} people={people} initial={messages} />;
}

async function FilesTab({ id, role, userId, people }: { id: string; role: Role; userId: string; people: Awaited<ReturnType<typeof getProjectPeople>> }) {
  const files = await getProjectFiles(id);
  return <ProjectFiles projectId={id} role={role} userId={userId} people={people} files={files} />;
}

async function MembersTab({
  id,
  role,
  userId,
  people,
  projectName,
}: {
  id: string;
  role: Role;
  userId: string;
  people: Awaited<ReturnType<typeof getProjectPeople>>;
  projectName: string;
}) {
  const invites = can(role, "manage") ? await getProjectInvites(id) : [];
  return <MembersPanel projectId={id} projectName={projectName} role={role} userId={userId} people={people} invites={invites} />;
}

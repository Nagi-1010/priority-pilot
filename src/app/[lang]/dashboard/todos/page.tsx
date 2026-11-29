import { Suspense } from "react";
import { TasksSkeleton } from "@/components/shell/PageSkeletons";
import { TodoApp } from "@/components/todos/TodoApp";
import { Alert } from "@/components/ui/Alert";
import { getT, pageTitle } from "@/i18n/server";
import { isSmartList } from "@/lib/todos/lists";
import { getTodosData } from "@/lib/todos/queries";

export const generateMetadata = pageTitle("nav.todos");

/** «قائمة المهام»: personal to-dos (Microsoft To Do style), apart from project tasks. ?list=myday|important|planned|tasks|<id> */
export default function TodosPage({ searchParams }: PageProps<"/[lang]/dashboard/todos">) {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TasksSkeleton />}>
        <TodosContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TodosContent({ searchParams }: Pick<PageProps<"/[lang]/dashboard/todos">, "searchParams">) {
  const sp = await searchParams;
  const raw = (Array.isArray(sp.list) ? sp.list[0] : sp.list) ?? "";
  const [t, data] = await Promise.all([getT(), getTodosData()]);
  const initialList = isSmartList(raw) || data.lists.some((l) => l.id === raw) ? raw : "myday";

  return (
    <>
      {data.loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
      <TodoApp
        today={data.today}
        lists={data.lists}
        todos={data.todos}
        steps={data.steps}
        projects={data.projects}
        initialList={initialList}
      />
    </>
  );
}

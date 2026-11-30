"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleCheck, FolderKanban, ListTodo, Search } from "lucide-react";
import { searchAction, type SearchResults } from "@/app/[lang]/dashboard/search-actions";
import { Spinner } from "@/components/ui/Spinner";
import { projectHref } from "@/lib/sharing/roles";
import { useT } from "@/i18n/client";

const DEBOUNCE_MS = 250;

/**
 * Top-bar search: a plain field. Typing shows matching tasks and projects right under it;
 * Enter opens «كل المهام» filtered by the text.
 */
export function SearchField() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const latest = useRef("");

  // Close and clear on navigation (render-time reset instead of an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
    setQuery("");
    setResults(null);
  }

  // Debounced search; only the latest answer is kept.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      latest.current = q;
      startTransition(async () => {
        const res = await searchAction(q);
        if (latest.current === q) setResults(res);
      });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const q = query.trim();
  const ready = q.length >= 2 && results !== null;
  const empty = ready && results.tasks.length === 0 && results.projects.length === 0;
  const close = () => setOpen(false);

  return (
    <form
      ref={rootRef}
      role="search"
      className="relative hidden w-full max-w-sm md:block"
      onSubmit={(e) => {
        e.preventDefault();
        setOpen(false);
        router.push(q ? `/dashboard/tasks?q=${encodeURIComponent(q)}` : "/dashboard/tasks");
      }}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <Search
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        name="q"
        type="search"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (e.target.value.trim().length < 2) setResults(null);
        }}
        onFocus={() => setOpen(true)}
        aria-label={t("search.label")}
        placeholder={t("search.placeholder")}
        className="h-9 w-full rounded-lg border border-line bg-surface-muted ps-9 pe-9 text-sm text-ink transition-colors outline-none placeholder:text-ink-subtle hover:border-line-strong focus:border-brand-300 focus:bg-surface focus:ring-3 focus:ring-brand-100"
      />
      {pending && (
        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-subtle">
          <Spinner className="size-3.5" />
        </span>
      )}

      {open && q.length >= 2 && (
        <div
          id="search-results"
          role="region"
          aria-label={t("search.results")}
          aria-live="polite"
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-[70vh] animate-pop-in overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-popover"
        >
          {!ready ? (
            <p className="px-3 py-3 text-sm text-ink-subtle">{t("search.searching")}</p>
          ) : empty ? (
            <p className="px-3 py-3 text-sm text-ink-subtle">{t("search.noResults")}</p>
          ) : (
            <>
              {results.tasks.length > 0 && (
                <ResultGroup label={t("search.tasks")}>
                  {results.tasks.map((task) => (
                    <ResultLink
                      key={task.id}
                      href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                      onClick={close}
                      icon={task.status === "done" ? CircleCheck : ListTodo}
                      title={task.title}
                      meta={task.project}
                      done={task.status === "done"}
                    />
                  ))}
                </ResultGroup>
              )}
              {results.projects.length > 0 && (
                <ResultGroup label={t("search.projects")}>
                  {results.projects.map((p) => (
                    <ResultLink
                      key={p.id}
                      href={projectHref(p.id)}
                      onClick={close}
                      icon={FolderKanban}
                      title={p.name}
                    />
                  ))}
                </ResultGroup>
              )}
              <Link
                href={`/dashboard/tasks?q=${encodeURIComponent(q)}`}
                onClick={close}
                className="mt-1 block rounded-lg border-t border-line px-3 py-2 text-xs font-medium text-brand-700 hover:bg-canvas"
              >
                {t("search.allResults", { query: q })}
              </Link>
            </>
          )}
        </div>
      )}
    </form>
  );
}

function ResultGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-1">
      <p className="px-3 pb-1 text-[11px] font-semibold text-ink-subtle">{label}</p>
      <ul>{children}</ul>
    </div>
  );
}

function ResultLink({
  href,
  onClick,
  icon: Icon,
  title,
  meta,
  done = false,
}: {
  href: string;
  onClick: () => void;
  icon: typeof ListTodo;
  title: string;
  meta?: string | null;
  done?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onClick}
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink outline-none hover:bg-canvas focus-visible:bg-canvas"
      >
        <Icon className={`size-4 shrink-0 ${done ? "text-success-700" : "text-ink-subtle"}`} aria-hidden="true" />
        <span dir="auto" className={`auto-dir min-w-0 flex-1 truncate ${done ? "text-ink-subtle line-through" : ""}`}>{title}</span>
        {meta && <span className="max-w-32 shrink-0 truncate text-xs text-ink-subtle">{meta}</span>}
      </Link>
    </li>
  );
}

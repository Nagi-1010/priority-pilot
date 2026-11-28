"use client";

import { useT } from "@/i18n/client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** Global search box. Ctrl/⌘+K focuses it; results open on "كل المهام" (?q=). */
export function SearchField() {
  const router = useRouter();
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      role="search"
      className="relative hidden w-full max-w-sm md:block"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        router.push(q ? `/dashboard/tasks?q=${encodeURIComponent(q)}` : "/dashboard/tasks");
      }}
    >
      <Search
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        name="q"
        type="search"
        aria-label={t("search.label")}
        placeholder={t("search.placeholder")}
        className="h-9 w-full rounded-lg border border-line bg-surface-muted ps-9 pe-16 text-sm text-ink transition-colors outline-none placeholder:text-ink-subtle hover:border-line-strong focus:border-brand-300 focus:bg-surface focus:ring-3 focus:ring-brand-100"
      />
      <kbd
        dir="ltr"
        className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[10px] font-medium text-ink-subtle"
      >
        Ctrl K
      </kbd>
    </form>
  );
}

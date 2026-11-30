"use client";

import { useT } from "@/i18n/client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { logout } from "@/app/[lang]/(auth)/actions";
import { Avatar } from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/Spinner";
import { useFormStatus } from "react-dom";

type Props = { name: string; email: string };

export function UserMenuDropdown({ name, email }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("account.menu")} — ${name}`}
        className="flex items-center gap-2 rounded-lg p-1 transition-colors outline-none hover:bg-canvas focus-visible:ring-2 focus-visible:ring-brand-200 xl:pe-2"
      >
        <Avatar name={name} size="sm" />
        <span className="hidden max-w-32 truncate text-sm font-medium text-ink xl:block">{name}</span>
        <ChevronDown
          className={`hidden size-3.5 text-ink-subtle transition-transform xl:block ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 top-full z-40 mt-2 w-64 origin-top animate-pop-in rounded-xl border border-line bg-surface p-1.5 shadow-popover"
        >
          <div className="flex items-center gap-3 px-2.5 py-2.5">
            <Avatar name={name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{name}</p>
              <p dir="ltr" className="truncate text-start text-xs text-ink-subtle">
                {email}
              </p>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link
            role="menuitem"
            href="/dashboard/settings"
            onClick={() => setOpen(false)}
            className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <Settings className="size-4" aria-hidden="true" />
            {t("nav.settings")}
          </Link>
          <form action={logout}>
            <LogoutItem />
          </form>
        </div>
      )}
    </div>
  );
}

function LogoutItem() {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <button
      type="submit"
      role="menuitem"
      disabled={pending}
      className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-danger-700 transition-colors hover:bg-danger-50 disabled:opacity-70"
    >
      {pending ? <Spinner /> : <LogOut className="size-4" aria-hidden="true" />}
      {pending ? t("account.signingOut") : t("account.signOut")}
    </button>
  );
}

"use client";

import { useT } from "@/i18n/client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { IconButton } from "@/components/ui/IconButton";
import { NavLinks } from "./NavLinks";

/** Hamburger + slide-in drawer for screens below `lg`. */
export function MobileNav() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <IconButton label={t("nav.openMenu")} className="lg:hidden" onClick={() => setOpen(true)} aria-expanded={open}>
        <Menu className="size-5" aria-hidden="true" />
      </IconButton>

      {/* Portal: the top bar's backdrop-blur would otherwise trap this fixed overlay inside it. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.menu")}>
            <div className="absolute inset-0 animate-fade-in bg-ink/30 backdrop-blur-[2px]" onClick={close} />
            <div className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] animate-drawer-in flex-col bg-surface shadow-popover">
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Link
                  href="/dashboard"
                  onClick={close}
                  className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
                >
                  <Logo />
                </Link>
                <IconButton label={t("nav.closeMenu")} onClick={close} autoFocus>
                  <X className="size-5" aria-hidden="true" />
                </IconButton>
              </div>
              <NavLinks onNavigate={close} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

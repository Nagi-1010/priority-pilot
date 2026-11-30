"use client";

import { useT } from "@/i18n/client";
import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleExclamationPoint } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { StatusScreen } from "./StatusScreen";

/** Body for every error.tsx: retry + a way home. */
export function ErrorView({ error, retry, homeHref }: { error: unknown; retry: () => void; homeHref: string }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;

  return (
    <StatusScreen
      icon={TriangleExclamationPoint}
      tone="danger"
      title={t("errors.title")}
      description={t("errors.description")}
    >
      <Button onClick={() => retry()}>
        <RotateCcw className="size-4" aria-hidden="true" />
        {t("errors.retry")}
      </Button>
      <Link href={homeHref} className={buttonClasses("secondary")}>
        {t("common.backToDashboard")}
      </Link>
      {digest && (
        <p dir="ltr" className="tabular w-full text-xs text-ink-subtle">
          {digest}
        </p>
      )}
    </StatusScreen>
  );
}

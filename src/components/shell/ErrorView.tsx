"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleExclamationPoint } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { StatusScreen } from "./StatusScreen";

/** Arabic body for every error.tsx: retry + a way home. */
export function ErrorView({ error, retry, homeHref }: { error: unknown; retry: () => void; homeHref: string }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;

  return (
    <StatusScreen
      icon={TriangleExclamationPoint}
      tone="danger"
      title="حدث خطأ غير متوقع"
      description="لم نتمكن من عرض هذه الصفحة الآن. بياناتك محفوظة؛ أعد المحاولة، وإن تكرر الخطأ فحدّث الصفحة بعد قليل."
    >
      <Button onClick={() => retry()}>
        <RotateCcw className="size-4" aria-hidden="true" />
        إعادة المحاولة
      </Button>
      <Link href={homeHref} className={buttonClasses("secondary")}>
        العودة إلى لوحة التحكم
      </Link>
      {digest && (
        <p dir="ltr" className="tabular w-full text-xs text-ink-subtle">
          {digest}
        </p>
      )}
    </StatusScreen>
  );
}

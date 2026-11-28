"use client";

import type { Msg } from "@/i18n/translate";
import { useT } from "@/i18n/client";
import { useState, useTransition } from "react";
import { DatabaseZap } from "lucide-react";
import { seedDemoData } from "@/app/[lang]/dashboard/actions";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";

/** Dev-only: fills the account with one realistic demo project. Renders nothing in production. */
export function SeedButton() {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<Msg>();

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        variant="secondary"
        size="sm"
        disabled={pending}
        aria-busy={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await seedDemoData();
            setError(res.error);
            if (!res.error) toast(t("toasts.seeded"));
          })
        }
      >
        {pending ? <Spinner /> : <DatabaseZap className="size-4" aria-hidden="true" />}
        {t("tasks.seed")}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-danger-700">
          {t(error)}
        </p>
      )}
    </div>
  );
}

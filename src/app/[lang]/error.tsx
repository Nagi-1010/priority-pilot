"use client";

import { ErrorView } from "@/components/shell/ErrorView";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center">
      <ErrorView error={error} retry={retry} homeHref="/dashboard" />
    </main>
  );
}

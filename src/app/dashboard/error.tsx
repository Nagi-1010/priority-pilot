"use client";

import { ErrorView } from "@/components/shell/ErrorView";

// Keeps the sidebar and top bar; only the page area shows the error.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} homeHref="/dashboard" />;
}

import type { ReactNode } from "react";

export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-8 space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="text-sm leading-6 text-ink-muted">{subtitle}</p>
    </div>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="mt-8 border-t border-line pt-6 text-center text-sm text-ink-muted">{children}</p>;
}

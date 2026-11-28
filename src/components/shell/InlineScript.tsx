"use client";

/**
 * A <script> that runs once while the HTML is parsed (before paint). On the client React keeps it inert
 * (type="text/plain") instead of warning about script tags; suppressHydrationWarning covers the swap.
 * Pattern from Next's "Preventing flash before hydration" guide.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

"use client";

import { useEffect } from "react";
import { Download } from "lucide-react";
import { useT } from "@/i18n/client";
import { Button } from "@/components/ui/Button";

/**
 * «تنزيل PDF»: opens the browser's print dialog (Save as PDF), so Arabic is shaped by the browser with the
 * page's own font. While printing (button or Ctrl+P) the page is light and the title is the file name.
 */
export function PrintButton({ fileName }: { fileName: string }) {
  const t = useT();
  useEffect(() => {
    const html = document.documentElement;
    let theme: string | undefined;
    let title = "";
    const before = () => {
      theme = html.dataset.theme;
      title = document.title;
      html.dataset.theme = "light";
      document.title = fileName;
    };
    const after = () => {
      if (theme) html.dataset.theme = theme;
      else delete html.dataset.theme;
      document.title = title;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [fileName]);

  return (
    <Button size="sm" onClick={() => window.print()}>
      <Download className="size-4" aria-hidden="true" />
      {t("report.download")}
    </Button>
  );
}

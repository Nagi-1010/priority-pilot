import { getT, pageTitle } from "@/i18n/server";
import { ChartColumn } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const generateMetadata = pageTitle("reports.title");

export default async function Page() {
  const t = await getT();
  return (
    <ComingSoon
      icon={ChartColumn}
      title={t("reports.title")}
      description={t("reports.description")}
    />
  );
}

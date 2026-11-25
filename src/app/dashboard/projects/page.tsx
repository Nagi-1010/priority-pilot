import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "المشاريع" };

export default function Page() {
  return (
    <ComingSoon
      icon={FolderKanban}
      title="المشاريع"
      description="أنشئ مشاريعك بأهدافها ومواعيد تسليمها، وتابع تقدّم كل مشروع لحظة بلحظة."
      features={[
        "إنشاء المشاريع بأهدافها",
        "موعد التسليم والأيام المتبقية",
        "نسبة الإنجاز لكل مشروع",
        "مهام كل مشروع في مكان واحد",
      ]}
    />
  );
}

import type { Metadata } from "next";
import { ChartColumn } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "التقارير" };

export default function Page() {
  return (
    <ComingSoon
      icon={ChartColumn}
      title="التقارير"
      description="تقارير أسبوعية عن الإنجاز والتأخير وتوزيع العمل على الفريق، جاهزة للمشاركة مع الإدارة."
      features={[
        "نسبة الإنجاز الأسبوعية",
        "اتجاه المهام المتأخرة",
        "توزيع العمل على الفريق",
        "تقدّم المشاريع عبر الزمن",
      ]}
    />
  );
}

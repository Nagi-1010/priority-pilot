import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "التنبيهات" };

export default function Page() {
  return (
    <ComingSoon
      icon={Bell}
      title="التنبيهات"
      description="تنبيهات المهام المتأخرة والتعارضات التي يكتشفها الذكاء الاصطناعي قبل أن تتحوّل إلى مشكلة."
      features={[
        "تنبيهات المهام المتأخرة",
        "تعارضات التبعيات",
        "ضغط العمل على شخص واحد",
        "مواعيد مستحيلة التحقيق",
      ]}
    />
  );
}

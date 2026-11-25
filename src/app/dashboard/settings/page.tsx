import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "الإعدادات" };

export default function Page() {
  return (
    <ComingSoon
      icon={Settings}
      title="الإعدادات"
      description="إدارة حسابك وتفضيلات العمل، مثل المنطقة الزمنية وأيام العمل وطريقة حساب الأولوية."
      features={[
        "الملف الشخصي والاسم",
        "المنطقة الزمنية وأيام العمل",
        "أوزان حساب الأولوية",
        "تفضيلات التنبيهات",
      ]}
    />
  );
}

import type { Metadata } from "next";
import { ListTodo } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "كل المهام" };

export default function Page() {
  return (
    <ComingSoon
      icon={ListTodo}
      title="كل المهام"
      description="أضف مهام مشاريعك وعدّلها وتابعها في مكان واحد، مع البحث والتصفية حسب المشروع والحالة والمسؤول."
      features={[
        "إضافة المهام وتعديلها",
        "تصفية حسب المشروع والحالة",
        "تحديد التبعيات بين المهام",
        "بحث فوري في كل المهام",
      ]}
    />
  );
}

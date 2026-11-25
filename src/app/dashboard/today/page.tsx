import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "مهام اليوم" };

export default function Page() {
  return (
    <ComingSoon
      icon={CalendarCheck}
      title="مهام اليوم"
      description="قائمة مركّزة بالمهام التي يجب أن تنجزها اليوم، مرتّبة تلقائيًا حسب الأثر والموعد النهائي."
      features={[
        "ترتيب تلقائي حسب درجة الأولوية",
        "المهام المتأخرة في المقدمة",
        "شرح سبب كل أولوية",
        "إنجاز سريع بنقرة واحدة",
      ]}
    />
  );
}

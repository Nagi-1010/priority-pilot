import type { Metadata } from "next";
import { Target } from "lucide-react";
import { ComingSoon } from "@/components/shell/ComingSoon";

export const metadata: Metadata = { title: "الأولويات" };

export default function Page() {
  return (
    <ComingSoon
      icon={Target}
      title="الأولويات"
      description="مصفوفة الأثر × الإلحاح لكل مهامك، مع درجة أولوية محسوبة من الأثر والجهد والموعد والتبعيات."
      features={[
        "مصفوفة الأثر والإلحاح",
        "درجة أولوية لكل مهمة",
        "إبراز المهام التي تعطّل غيرها",
        "شرح الذكاء الاصطناعي للترتيب",
      ]}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { AuthFooter, AuthHeader } from "@/components/auth/AuthHeader";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "إنشاء حساب" };

export default function SignupPage() {
  return (
    <>
      <AuthHeader
        title="أنشئ حسابك"
        subtitle="ابدأ بترتيب مهام فريقك حسب الأثر والموعد النهائي في دقائق."
      />
      <SignupForm />
      <AuthFooter>
        لديك حساب بالفعل؟{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700 hover:underline">
          سجّل الدخول
        </Link>
      </AuthFooter>
    </>
  );
}

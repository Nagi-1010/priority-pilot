import type { Metadata } from "next";
import Link from "next/link";
import { AuthFooter, AuthHeader } from "@/components/auth/AuthHeader";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default function LoginPage() {
  return (
    <>
      <AuthHeader title="مرحبًا بعودتك" subtitle="سجّل دخولك لمتابعة أولويات مشاريعك." />
      <LoginForm />
      <AuthFooter>
        ليس لديك حساب؟{" "}
        <Link href="/signup" className="font-medium text-brand-600 hover:text-brand-700 hover:underline">
          أنشئ حسابًا جديدًا
        </Link>
      </AuthFooter>
    </>
  );
}

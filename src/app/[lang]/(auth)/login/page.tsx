import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { AuthFooter, AuthHeader } from "@/components/auth/AuthHeader";
import { LoginForm } from "@/components/auth/LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("auth.login.title") };
}

export default async function LoginPage() {
  const t = await getT();
  return (
    <>
      <AuthHeader title={t("auth.login.heading")} subtitle={t("auth.login.subtitle")} />
      <LoginForm />
      <AuthFooter>
        {t("auth.login.noAccount")}{" "}
        <Link href="/signup" className="font-medium text-brand-700 hover:text-brand-800 hover:underline">
          {t("auth.login.createAccount")}
        </Link>
      </AuthFooter>
    </>
  );
}

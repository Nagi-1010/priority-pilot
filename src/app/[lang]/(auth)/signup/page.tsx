import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { AuthFooter, AuthHeader } from "@/components/auth/AuthHeader";
import { SignupForm } from "@/components/auth/SignupForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("auth.signup.title") };
}

export default async function SignupPage() {
  const t = await getT();
  return (
    <>
      <AuthHeader title={t("auth.signup.heading")} subtitle={t("auth.signup.subtitle")} />
      <SignupForm />
      <AuthFooter>
        {t("auth.signup.haveAccount")}{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:text-brand-800 hover:underline">
          {t("auth.signup.signIn")}
        </Link>
      </AuthFooter>
    </>
  );
}

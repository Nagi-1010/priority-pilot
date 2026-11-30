"use client";

import { useT } from "@/i18n/client";
import { useActionState } from "react";
import { signup, type SignupState } from "@/app/[lang]/(auth)/actions";
import { MIN_PASSWORD_LENGTH, readSignupForm, validateSignup } from "@/lib/auth/validation";
import { Alert } from "@/components/ui/Alert";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useClientValidation } from "./useClientValidation";

const initialState: SignupState = {};

export function SignupForm() {
  const t = useT();
  const [state, formAction] = useActionState(signup, initialState);
  const { clientErrors, onSubmit, onInput } = useClientValidation((formData) =>
    validateSignup(readSignupForm(formData)),
  );
  const errors = clientErrors ?? state.fieldErrors ?? {};
  const showServerMessages = !clientErrors;

  return (
    <form action={formAction} onSubmit={onSubmit} onInput={onInput} noValidate className="space-y-5">
      {showServerMessages && state.error && <Alert tone="error">{t(state.error)}</Alert>}
      {showServerMessages && state.message && <Alert tone="success">{t(state.message)}</Alert>}

      <Input
        name="fullName"
        label={t("auth.fields.fullName")}
        placeholder={t("auth.fields.fullNamePlaceholder")}
        autoComplete="name"
        defaultValue={state.values?.fullName}
        error={errors.fullName}
      />
      <Input
        name="email"
        type="email"
        label={t("auth.fields.email")}
        placeholder="name@company.com"
        autoComplete="email"
        ltr
        defaultValue={state.values?.email}
        error={errors.email}
      />
      <Input
        name="password"
        type="password"
        label={t("auth.fields.password")}
        placeholder="••••••••"
        autoComplete="new-password"
        ltr
        hint={t("auth.fields.passwordHint", { count: MIN_PASSWORD_LENGTH })}
        error={errors.password}
      />
      <Input
        name="confirmPassword"
        type="password"
        label={t("auth.fields.confirmPassword")}
        placeholder="••••••••"
        autoComplete="new-password"
        ltr
        error={errors.confirmPassword}
      />

      <SubmitButton fullWidth pendingText={t("auth.signup.pending")}>
        {t("auth.signup.submit")}
      </SubmitButton>
    </form>
  );
}

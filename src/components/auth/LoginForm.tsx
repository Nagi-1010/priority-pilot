"use client";

import { useT } from "@/i18n/client";
import { useActionState } from "react";
import { login, type LoginState } from "@/app/[lang]/(auth)/actions";
import { readLoginForm, validateLogin } from "@/lib/auth/validation";
import { Alert } from "@/components/ui/Alert";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useClientValidation } from "./useClientValidation";

const initialState: LoginState = {};

export function LoginForm() {
  const t = useT();
  const [state, formAction] = useActionState(login, initialState);
  const { clientErrors, onSubmit, onInput } = useClientValidation((formData) =>
    validateLogin(readLoginForm(formData)),
  );
  const errors = clientErrors ?? state.fieldErrors ?? {};

  return (
    <form action={formAction} onSubmit={onSubmit} onInput={onInput} noValidate className="space-y-5">
      {state.error && !clientErrors && <Alert tone="error">{t(state.error)}</Alert>}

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
        autoComplete="current-password"
        ltr
        error={errors.password}
      />

      <SubmitButton fullWidth pendingText={t("auth.login.pending")}>
        {t("auth.login.submit")}
      </SubmitButton>
    </form>
  );
}

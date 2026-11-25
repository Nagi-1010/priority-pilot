"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/(auth)/actions";
import { readLoginForm, validateLogin } from "@/lib/auth/validation";
import { Alert } from "@/components/ui/Alert";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useClientValidation } from "./useClientValidation";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction] = useActionState(login, initialState);
  const { clientErrors, onSubmit, onInput } = useClientValidation((formData) =>
    validateLogin(readLoginForm(formData)),
  );
  const errors = clientErrors ?? state.fieldErrors ?? {};

  return (
    <form action={formAction} onSubmit={onSubmit} onInput={onInput} noValidate className="space-y-5">
      {state.error && !clientErrors && <Alert tone="error">{state.error}</Alert>}

      <Input
        name="email"
        type="email"
        label="البريد الإلكتروني"
        placeholder="name@company.com"
        autoComplete="email"
        ltr
        defaultValue={state.values?.email}
        error={errors.email}
      />
      <Input
        name="password"
        type="password"
        label="كلمة المرور"
        placeholder="••••••••"
        autoComplete="current-password"
        ltr
        error={errors.password}
      />

      <SubmitButton fullWidth pendingText="جارٍ تسجيل الدخول…">
        تسجيل الدخول
      </SubmitButton>
    </form>
  );
}

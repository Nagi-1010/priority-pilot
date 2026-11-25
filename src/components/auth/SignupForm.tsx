"use client";

import { useActionState } from "react";
import { signup, type SignupState } from "@/app/(auth)/actions";
import { MIN_PASSWORD_LENGTH, readSignupForm, validateSignup } from "@/lib/auth/validation";
import { Alert } from "@/components/ui/Alert";
import { Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useClientValidation } from "./useClientValidation";

const initialState: SignupState = {};

export function SignupForm() {
  const [state, formAction] = useActionState(signup, initialState);
  const { clientErrors, onSubmit, onInput } = useClientValidation((formData) =>
    validateSignup(readSignupForm(formData)),
  );
  const errors = clientErrors ?? state.fieldErrors ?? {};
  const showServerMessages = !clientErrors;

  return (
    <form action={formAction} onSubmit={onSubmit} onInput={onInput} noValidate className="space-y-5">
      {showServerMessages && state.error && <Alert tone="error">{state.error}</Alert>}
      {showServerMessages && state.message && <Alert tone="success">{state.message}</Alert>}

      <Input
        name="fullName"
        label="الاسم الكامل"
        placeholder="مثال: سارة العتيبي"
        autoComplete="name"
        defaultValue={state.values?.fullName}
        error={errors.fullName}
      />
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
        autoComplete="new-password"
        ltr
        hint={`${MIN_PASSWORD_LENGTH} أحرف على الأقل.`}
        error={errors.password}
      />
      <Input
        name="confirmPassword"
        type="password"
        label="تأكيد كلمة المرور"
        placeholder="••••••••"
        autoComplete="new-password"
        ltr
        error={errors.confirmPassword}
      />

      <SubmitButton fullWidth pendingText="جارٍ إنشاء الحساب…">
        إنشاء حساب
      </SubmitButton>
    </form>
  );
}

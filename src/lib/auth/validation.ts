// Pure validators shared by the client forms and the server actions.
// Each returns a map of field → message (translated by the form; empty when valid).

import { msg, type Msg } from "@/i18n/translate";

export type FieldErrors<Field extends string> = Partial<Record<Field, Msg>>;

export type LoginField = "email" | "password";
export type SignupField = "fullName" | "email" | "password" | "confirmPassword";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 8;

function validateEmail(email: string): Msg | undefined {
  if (!email) return msg("validation.emailRequired");
  if (!EMAIL_PATTERN.test(email)) return msg("validation.emailInvalid");
}

export function validateLogin(values: { email: string; password: string }) {
  const errors: FieldErrors<LoginField> = {};
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) errors.password = msg("validation.passwordRequired");
  return errors;
}

export function validateSignup(values: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  const errors: FieldErrors<SignupField> = {};

  if (!values.fullName) errors.fullName = msg("validation.nameRequired");
  else if (values.fullName.length < 2) errors.fullName = msg("validation.nameShort");
  else if (values.fullName.length > 80) errors.fullName = msg("validation.nameLong");

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (!values.password) errors.password = msg("validation.passwordRequired");
  else if (values.password.length < MIN_PASSWORD_LENGTH)
    errors.password = msg("validation.passwordShort", { count: MIN_PASSWORD_LENGTH });

  if (!values.confirmPassword) errors.confirmPassword = msg("validation.confirmRequired");
  else if (values.confirmPassword !== values.password) errors.confirmPassword = msg("validation.passwordMismatch");

  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

/** Reads and normalizes form fields. Passwords are never trimmed. */
export function readLoginForm(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  };
}

export function readSignupForm(formData: FormData) {
  return {
    fullName: String(formData.get("fullName") ?? "").trim().replace(/\s+/g, " "),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };
}

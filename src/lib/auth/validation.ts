// Pure validators shared by the client forms and the server actions.
// Each returns a map of field → Arabic error message (empty when valid).

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type LoginField = "email" | "password";
export type SignupField = "fullName" | "email" | "password" | "confirmPassword";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 8;

function validateEmail(email: string): string | undefined {
  if (!email) return "يرجى إدخال البريد الإلكتروني.";
  if (!EMAIL_PATTERN.test(email)) return "صيغة البريد الإلكتروني غير صحيحة.";
}

export function validateLogin(values: { email: string; password: string }) {
  const errors: FieldErrors<LoginField> = {};
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) errors.password = "يرجى إدخال كلمة المرور.";
  return errors;
}

export function validateSignup(values: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  const errors: FieldErrors<SignupField> = {};

  if (!values.fullName) errors.fullName = "يرجى إدخال الاسم الكامل.";
  else if (values.fullName.length < 2) errors.fullName = "الاسم قصير جدًا.";
  else if (values.fullName.length > 80) errors.fullName = "الاسم طويل جدًا (80 حرفًا كحد أقصى).";

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (!values.password) errors.password = "يرجى إدخال كلمة المرور.";
  else if (values.password.length < MIN_PASSWORD_LENGTH)
    errors.password = `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`;

  if (!values.confirmPassword) errors.confirmPassword = "يرجى تأكيد كلمة المرور.";
  else if (values.confirmPassword !== values.password)
    errors.confirmPassword = "كلمتا المرور غير متطابقتين.";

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

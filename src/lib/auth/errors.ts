// Maps Supabase Auth error codes to clear Arabic messages.
// Codes reference: https://supabase.com/docs/guides/auth/debugging/error-codes

const MESSAGES: Record<string, string> = {
  invalid_credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  user_already_exists: "هذا البريد الإلكتروني مسجّل مسبقًا. جرّب تسجيل الدخول.",
  email_exists: "هذا البريد الإلكتروني مسجّل مسبقًا. جرّب تسجيل الدخول.",
  weak_password: "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل تجمع بين حروف وأرقام.",
  email_not_confirmed: "لم يتم تأكيد بريدك الإلكتروني بعد. تحقق من صندوق الوارد ثم حاول مجددًا.",
  email_address_invalid: "عنوان البريد الإلكتروني غير صالح.",
  over_email_send_rate_limit: "تم إرسال عدد كبير من الرسائل. حاول مرة أخرى بعد قليل.",
  over_request_rate_limit: "محاولات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مجددًا.",
  signup_disabled: "إنشاء الحسابات الجديدة معطّل حاليًا.",
  user_banned: "تم إيقاف هذا الحساب.",
  validation_failed: "تحقق من صحة البيانات المدخلة.",
};

export const GENERIC_ERROR = "حدث خطأ غير متوقع. حاول مرة أخرى.";
export const NETWORK_ERROR = "تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وإعدادات Supabase.";
export const CONFIG_ERROR = "إعدادات Supabase غير مكتملة. أضف المفاتيح في ملف ‎.env.local‎ ثم أعد تشغيل الخادم.";

type AuthErrorLike = { code?: string; name?: string; status?: number; message?: string };

export function translateAuthError(error: AuthErrorLike): string {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return NETWORK_ERROR;
  console.error("[auth] Unmapped Supabase error:", error);
  return GENERIC_ERROR;
}

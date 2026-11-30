// Maps Supabase Auth error codes to clear messages (`auth.errors.*`, translated by the form).
// Codes reference: https://supabase.com/docs/guides/auth/debugging/error-codes

import { msg, type MessageKey, type Msg } from "@/i18n/translate";

const MESSAGES: Record<string, MessageKey> = {
  invalid_credentials: "auth.errors.invalidCredentials",
  user_already_exists: "auth.errors.alreadyRegistered",
  email_exists: "auth.errors.alreadyRegistered",
  weak_password: "auth.errors.weakPassword",
  email_not_confirmed: "auth.errors.emailNotConfirmed",
  email_address_invalid: "auth.errors.emailInvalid",
  over_email_send_rate_limit: "auth.errors.emailRateLimit",
  over_request_rate_limit: "auth.errors.requestRateLimit",
  signup_disabled: "auth.errors.signupDisabled",
  user_banned: "auth.errors.banned",
  validation_failed: "auth.errors.validationFailed",
};

export const GENERIC_ERROR = msg("auth.errors.generic");
export const NETWORK_ERROR = msg("auth.errors.network");
export const CONFIG_ERROR = msg("auth.errors.config");

type AuthErrorLike = { code?: string; name?: string; status?: number; message?: string };

export function translateAuthError(error: AuthErrorLike): Msg {
  if (error.code && MESSAGES[error.code]) return msg(MESSAGES[error.code]);
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return NETWORK_ERROR;
  console.error("[auth] Unmapped Supabase error:", error);
  return GENERIC_ERROR;
}

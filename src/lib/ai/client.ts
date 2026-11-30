import Anthropic from "@anthropic-ai/sdk";
import type { Locale } from "@/i18n/config";
import type { MessageKey } from "@/i18n/translate";

/**
 * Server-only Claude client. Import this only from Server Actions / Server Components:
 * the key is read from a non-public env var, so it never reaches the browser bundle.
 */
export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
/** Hard ceiling for one request; no retries, so the button never waits longer than this. */
export const AI_TIMEOUT_MS = 20_000;

let cached: Anthropic | null = null;

/** Null when ANTHROPIC_API_KEY is missing — callers fall back to the deterministic reasons. */
export function getAnthropic(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  cached ??= new Anthropic({ apiKey, timeout: AI_TIMEOUT_MS, maxRetries: 0 });
  return cached;
}

export type AiFailure = "no_key" | "timeout" | "error" | "invalid";
export type AiResult<T> = { ok: true; data: T } | { ok: false; reason: AiFailure };

/** Gentle notice shown next to the deterministic fallback (`ai.failure.*`, translated where shown). */
export const AI_FAILURE_MESSAGES: Record<AiFailure, MessageKey> = {
  no_key: "ai.failure.no_key",
  timeout: "ai.failure.timeout",
  error: "ai.failure.error",
  invalid: "ai.failure.invalid",
};

/** The language Claude must answer in. */
export function replyLanguage(locale: Locale): string {
  return locale === "ar" ? "simple Modern Standard Arabic" : "plain, simple English";
}

/** Maps a thrown SDK error to a failure reason (logged server-side, never shown raw). */
export function failureOf(error: unknown, label: string): AiFailure {
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    console.warn(`[ai:${label}] timed out after ${AI_TIMEOUT_MS}ms`);
    return "timeout";
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`[ai:${label}] API error ${error.status ?? ""}:`, error.message);
  } else {
    console.error(`[ai:${label}] failed:`, error);
  }
  return "error";
}

/** Concatenated text of a response, or null when Claude stopped early / refused. */
export function textOf(message: Anthropic.Message, label: string): string | null {
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") {
    console.warn(`[ai:${label}] stop_reason=${message.stop_reason}`);
    return null;
  }
  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  return text || null;
}

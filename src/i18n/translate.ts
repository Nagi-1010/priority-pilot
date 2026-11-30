import type ar from "@/messages/ar.json";
import { intlLocale, type Locale } from "./config";

/**
 * Tiny translator (no library). Messages are nested JSON; a leaf is either a string with `{name}`
 * placeholders or a plural object ({ zero, one, two, few, many, other }) picked by Intl.PluralRules
 * on the `count` value. Pure: used on the server (getT), in the browser (useT) and in tests.
 */

type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";
type Plural = Partial<Record<PluralCategory, string>> & { other: string };

/** Same keys as ar.json; plural objects may use different categories per language. */
type Shape<T> = T extends string ? string : T extends { other: string } ? Plural : { [K in keyof T]: Shape<T[K]> };
export type Messages = Shape<typeof ar>;

type Paths<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends { other: string }
      ? `${P}${K}`
      : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Every translatable key, e.g. "nav.today" or "time.days". */
export type MessageKey = Paths<typeof ar>;

/** A date filled in by the translator in the reader's language. */
export type DateValue = { date: string; format: "short" | "long" | "weekday" | "weekdayShort" | "day" };
export type MsgValue = string | number | Msg | DateValue;

/**
 * A message to translate later. Pure code (scoring, conflicts, alerts, validation) returns these
 * instead of text, so the same result can be shown in either language. Plain JSON: safe to pass
 * from a Server Action or Server Component to a Client Component.
 */
export type Msg = { key: MessageKey; values?: Record<string, MsgValue> };

export function msg(key: MessageKey, values?: Record<string, MsgValue>): Msg {
  return values ? { key, values } : { key };
}

export type Translator = {
  (key: MessageKey | Msg, values?: Record<string, MsgValue>): string;
  locale: Locale;
  /** Same as t(), with a capital first letter (English labels that stand alone, e.g. "Tomorrow"). */
  cap: (key: MessageKey | Msg, values?: Record<string, MsgValue>) => string;
  /** "25 November" / "25 نوفمبر" (short), with weekday and year (long), or the weekday alone. */
  date: (iso: string, format?: DateValue["format"]) => string;
};

function lookup(messages: unknown, key: string): string | Plural | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" || (node !== null && typeof node === "object" && "other" in node)
    ? (node as string | Plural)
    : undefined;
}

const DATE_OPTIONS: Record<DateValue["format"], Intl.DateTimeFormatOptions> = {
  short: { day: "numeric", month: "long" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  weekday: { weekday: "long" },
  weekdayShort: { weekday: "short" },
  day: { day: "numeric" },
};

export function createTranslator(messages: Messages, locale: Locale): Translator {
  const plurals = new Intl.PluralRules(locale);
  const formatters = new Map<string, Intl.DateTimeFormat>();

  const date = (iso: string, format: DateValue["format"] = "short") => {
    let f = formatters.get(format);
    if (!f) {
      f = new Intl.DateTimeFormat(intlLocale(locale), { timeZone: "UTC", ...DATE_OPTIONS[format] });
      formatters.set(format, f);
    }
    return f.format(new Date(`${iso}T00:00:00Z`));
  };

  const value = (v: MsgValue): string => {
    if (typeof v === "string") return v;
    if (typeof v === "number") return String(v);
    if ("date" in v) return date(v.date, v.format);
    return t(v.key, v.values);
  };

  function t(keyOrMsg: MessageKey | Msg, values?: Record<string, MsgValue>): string {
    if (typeof keyOrMsg === "object") return t(keyOrMsg.key, keyOrMsg.values);
    const entry = lookup(messages, keyOrMsg);
    if (entry === undefined) {
      if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing "${keyOrMsg}" (${locale})`);
      return keyOrMsg;
    }
    const template =
      typeof entry === "string" ? entry : (entry[plurals.select(Number(values?.count ?? 0))] ?? entry.other);
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
      values && name in values ? value(values[name]) : match,
    );
  }

  const cap = (key: MessageKey | Msg, values?: Record<string, MsgValue>) => {
    const text = t(key, values);
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  };

  return Object.assign(t, { locale, date, cap });
}

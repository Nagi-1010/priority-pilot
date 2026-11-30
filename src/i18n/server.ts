import { cookies } from "next/headers";
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { createTranslator, type MessageKey, type Messages, type Translator } from "./translate";

/** Both dictionaries (the `en` assignment also type-checks that en.json has every key of ar.json). */
const MESSAGES: Record<Locale, Messages> = { ar, en };

export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale];
}

/** Server Components: the language of the current route (the hidden /[lang] segment). */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

export async function getT(): Promise<Translator> {
  const locale = await getLocale();
  return createTranslator(MESSAGES[locale], locale);
}

/** Server Actions can't read root params: they use the `locale` cookie the proxy routed with. */
export async function getActionLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getActionT(): Promise<Translator> {
  const locale = await getActionLocale();
  return createTranslator(MESSAGES[locale], locale);
}

/** `export const generateMetadata = pageTitle("nav.alerts");` — a page title in the route's language. */
export function pageTitle(key: MessageKey) {
  return async () => ({ title: (await getT())(key) });
}

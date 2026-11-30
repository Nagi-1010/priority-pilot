"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import { createTranslator, type Messages, type Translator } from "./translate";

const I18nContext = createContext<Translator | null>(null);

/** Root layout wraps the app in this with the current language's messages only. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  const t = useMemo(() => createTranslator(messages, locale), [messages, locale]);
  return <I18nContext.Provider value={t}>{children}</I18nContext.Provider>;
}

/** Client Components: `const t = useT(); t("nav.today")`, `t(msg)`, `t.date(iso)`, `t.locale`. */
export function useT(): Translator {
  const t = useContext(I18nContext);
  if (!t) throw new Error("useT() must be used inside <I18nProvider>");
  return t;
}

import { readFileSync } from "node:fs";
import path from "node:path";
import type { Locale } from "./config";
import { createTranslator, type Messages, type Translator } from "./translate";

/** Unit tests only: a translator over the real message files (read from disk, no bundler needed). */
export function testTranslator(locale: Locale): Translator {
  const file = path.resolve(import.meta.dirname, `../messages/${locale}.json`);
  return createTranslator(JSON.parse(readFileSync(file, "utf8")) as Messages, locale);
}

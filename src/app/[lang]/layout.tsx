import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { InlineScript } from "@/components/shell/InlineScript";
import { Toaster } from "@/components/ui/Toast";
import { dirOf, LOCALES } from "@/i18n/config";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getT, messagesFor } from "@/i18n/server";
import { THEME_SCRIPT } from "@/lib/preferences/theme";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

// Same family for English, so both languages look alike.
const plexLatin = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-latin",
  display: "swap",
});

/** Both languages are prerendered; src/proxy.ts picks one per request from the `locale` cookie. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: t("app.name"), template: `%s · ${t("app.name")}` },
    description: t("app.description"),
    // Installable app (PWA): one manifest per language so the home-screen name matches the interface.
    manifest: `/manifest-${t.locale}.webmanifest`,
    appleWebApp: { capable: true, title: t("app.name"), statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    // data-theme is corrected before paint by THEME_SCRIPT (cookie or OS setting), hence suppressHydrationWarning.
    <html
      lang={locale}
      dir={dirOf(locale)}
      data-theme="light"
      suppressHydrationWarning
      className={`${plexArabic.variable} ${plexLatin.variable} h-full antialiased`}
    >
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-full font-sans">
        <I18nProvider locale={locale} messages={messagesFor(locale)}>
          {children}
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}

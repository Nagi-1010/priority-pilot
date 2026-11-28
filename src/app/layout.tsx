import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { Toaster } from "@/components/ui/Toast";
import { THEME_SCRIPT } from "@/lib/preferences/theme";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "موجّه الأولويات",
    template: "%s · موجّه الأولويات",
  },
  description:
    "رتّب مهام مشروعك حسب الأثر والموعد النهائي، واعرف بمساعدة الذكاء الاصطناعي لماذا تبدأ بهذه المهمة أولًا.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is corrected before paint by THEME_SCRIPT (cookie or OS setting), hence suppressHydrationWarning.
    <html
      lang="ar"
      dir="rtl"
      data-theme="light"
      suppressHydrationWarning
      className={`${plexArabic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}

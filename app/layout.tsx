import type { Metadata } from "next";
import "./globals.css";
import "./product.css";
import { headers } from "next/headers";
import { LanguageContext } from "../components/LanguageContext";
export const metadata: Metadata = {
  title: "دعوات | Invitations Studio",
  description: "استوديو دعوات للمناسبات. صمّم دعوتك وعدّل تفاصيلها.",
};
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const language = (await headers()).get("x-dawat-language") === "en" ? "en" : "ar";
  return (
    <html lang={language === "ar" ? "ar-SA" : "en"} dir={language === "ar" ? "rtl" : "ltr"}>
      <body><LanguageContext value={language}>{children}</LanguageContext></body>
    </html>
  );
}

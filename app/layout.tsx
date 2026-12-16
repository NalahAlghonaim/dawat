import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./product.css";
import "./editor.css";
import { headers } from "next/headers";
import Script from "next/script";
import { LanguageContext } from "../components/LanguageContext";
import { siteOrigin } from "../lib/site";

const description = "صمّموا دعوة تنفتح مثل الرسالة، وأرسلوها لكل ضيف باسمه بالإيميل أو الواتساب، وتابعوا مين بيحضر. Design an invitation, send it to every guest by name, and track replies.";
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: "دعوات | Dawat invitation studio", template: "%s | دعوات" },
  description,
  applicationName: "دعوات Dawat",
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website", siteName: "دعوات Dawat", title: "دعوات | Dawat invitation studio", description,
    locale: "ar_SA", alternateLocale: ["en_GB"],
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "دعوات Dawat" }],
  },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#fcfaf6", colorScheme: "light" };
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const language = (await headers()).get("x-dawat-language") === "en" ? "en" : "ar";
  return (
    <html lang={language === "ar" ? "ar-SA" : "en"} dir={language === "ar" ? "rtl" : "ltr"}>
      <body suppressHydrationWarning><LanguageContext value={language}>{children}</LanguageContext><Script src="https://app.merryshipmas.com/u.js" data-project="dawat-060811" strategy="afterInteractive" /></body>
    </html>
  );
}

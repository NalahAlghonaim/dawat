"use client";
import { usePathname } from "next/navigation";
import { SiteHeader, SiteFooter } from "./SiteChrome";
import { useInitialLanguage } from "./LanguageContext";
import { signInDestination } from "../lib/invitation-links";
import { useEffect, useState, type ReactNode } from "react";
export function useAccountLanguage() {
  const initialLanguage = useInitialLanguage();
  const [language, setLanguage] = useState<"ar" | "en">(initialLanguage);
  useEffect(() => {
    const selected = new URLSearchParams(location.search).get("lang");
    const value = selected === "ar" || selected === "en" ? selected : initialLanguage;
    setLanguage(value);
  }, []);
  return { language, t: (ar: string, en: string) => language === "ar" ? ar : en };
}
export function AccountShell({ children, language }: { children: ReactNode; language: "ar" | "en" }) {
  const pathname = usePathname();
  const [languageHref, setLanguageHref] = useState("?lang=" + (language === "ar" ? "en" : "ar"));
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const alternate = language === "ar" ? "en" : "ar";
    query.set("lang", alternate);
    if (query.has("next")) query.set("next", signInDestination(location.search, alternate).split("?")[0] + "?lang=" + alternate);
    setLanguageHref("?" + query.toString());
    document.documentElement.lang = language === "ar" ? "ar-SA" : "en";
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  return <div className="app-frame" dir={language === "ar" ? "rtl" : "ltr"}>
    <SiteHeader language={language} languageHref={languageHref} active={pathname === "/account" ? "account" : pathname === "/guests" ? "guests" : pathname === "/support" ? "support" : undefined} />
    <main className="account-page" id="page-content">{children}</main>
    <SiteFooter language={language} />
  </div>;
}

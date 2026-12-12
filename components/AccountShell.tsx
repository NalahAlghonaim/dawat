"use client";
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
  return <main className="account-page" dir={language === "ar" ? "rtl" : "ltr"}>
    <header><a href={"/?lang=" + language}>دعوات · DAWAT</a>
      <nav><a href={"/account?lang=" + language}>{language === "ar" ? "حسابي" : "My account"}</a>
      <a href={languageHref}>{language === "ar" ? "English" : "العربية"}</a></nav>
    </header>
    {children}
    <footer className="account-footer"><a href={"/privacy?lang=" + language}>{language === "ar" ? "الخصوصية" : "Privacy"}</a>
      <a href={"/support?lang=" + language}>{language === "ar" ? "الدعم" : "Support"}</a></footer>
  </main>;
}

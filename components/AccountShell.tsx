"use client";
import { useEffect, useState, type ReactNode } from "react";
export function useAccountLanguage() {
  const [language, setLanguage] = useState<"ar" | "en">("ar");
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "ar";
    setLanguage(value);
    document.documentElement.lang = value === "ar" ? "ar-SA" : "en";
    document.documentElement.dir = value === "ar" ? "rtl" : "ltr";
  }, []);
  return { language, t: (ar: string, en: string) => language === "ar" ? ar : en };
}
export function AccountShell({ children, language }: { children: ReactNode; language: "ar" | "en" }) {
  return <main className="account-page" dir={language === "ar" ? "rtl" : "ltr"}>
    <header><a href={"/?lang=" + language}>دعوات · DAWAT</a>
      <nav><a href={"/account?lang=" + language}>{language === "ar" ? "حسابي" : "My account"}</a>
      <a href={"?lang=" + (language === "ar" ? "en" : "ar")}>{language === "ar" ? "English" : "العربية"}</a></nav>
    </header>
    {children}
  </main>;
}

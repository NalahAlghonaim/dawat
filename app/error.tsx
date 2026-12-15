"use client";
import { AccountShell } from "../components/AccountShell";
import { useInitialLanguage } from "../components/LanguageContext";
import { Icon } from "../components/Icon";

export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const language = useInitialLanguage();
  const ar = language === "ar";
  return <AccountShell language={language}><section className="page-fallback" role="alert">
    <span className="fallback-mark"><Icon name="flower" size={36} /></span>
    <h1>{ar ? "الصفحة ما فتحت الحين" : "We couldn’t open this page"}</h1>
    <p>{ar ? "جرّبوا مرة ثانية. إذا استمرت المشكلة، تواصلوا معنا من صفحة المساعدة." : "Please try again. If it keeps happening, you can reach us through Help & support."}</p>
    <button className="primary" onClick={reset}>{ar ? "إعادة المحاولة" : "Try again"}</button>
  </section></AccountShell>;
}

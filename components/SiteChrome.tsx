"use client";
import { Icon } from "./Icon";
import type { Language } from "../lib/invitation";

export function SiteHeader({ language, languageHref, onLanguage, onStudio, onTemplates, active, disabled = false }: {
  language: Language; languageHref?: string; onLanguage?: () => void;
  onStudio?: () => void; onTemplates?: () => void; active?: "studio" | "templates" | "account" | "guests" | "support";
  disabled?: boolean;
}) {
  const ar = language === "ar";
  const home = "/?lang=" + language;
  const studio = "/studio?lang=" + language;
  return <header className="site-header">
    <a className="skip-link" href="#page-content">{ar ? "تخطّي للمحتوى" : "Skip to content"}</a>
    <div className="site-header-inner">
      <a className="site-brand" href={home} aria-label={ar ? "دعوات، الصفحة الرئيسية" : "Dawat home"}>
        <span className="site-brand-mark"><Icon name="flower" size={28} /></span>
        <span lang="ar">دعوات</span><span className="site-brand-en" lang="en">dawat</span>
      </a>
      <nav className="site-navigation" aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}>
        {onStudio ? <button disabled={disabled} aria-current={active === "studio" ? "page" : undefined} onClick={onStudio}>{ar ? "الاستوديو" : "Studio"}</button>
          : <a href={studio}>{ar ? "الاستوديو" : "Studio"}</a>}
        {onTemplates ? <button disabled={disabled} aria-current={active === "templates" ? "page" : undefined} onClick={onTemplates}>{ar ? "القوالب" : "Templates"}</button>
          : <a href={studio + "&view=templates"}>{ar ? "القوالب" : "Templates"}</a>}
        <a href={"/account?lang=" + language} aria-current={active === "account" ? "page" : undefined}>{ar ? "دعواتي" : "My invitations"}</a>
        <a href={"/guests?lang=" + language} aria-current={active === "guests" ? "page" : undefined}>{ar ? "قوائم الضيوف" : "Guest lists"}</a>
      </nav>
      {onLanguage ? <button className="site-language" disabled={disabled} onClick={onLanguage}><Icon name="globe" size={17} />{ar ? "English" : "العربية"}</button>
        : <a className="site-language" href={languageHref ?? ("?lang=" + (ar ? "en" : "ar"))} lang={ar ? "en" : "ar"}><Icon name="globe" size={17} />{ar ? "English" : "العربية"}</a>}
    </div>
  </header>;
}

export function SiteFooter({ language }: { language: Language }) {
  const ar = language === "ar";
  return <footer className="site-footer"><div><a className="footer-brand" href={"/?lang=" + language}><Icon name="flower" size={20} />{ar ? "دعوات" : "dawat"}</a>
    <p>{ar ? "دعوات للمناسبات واللمّات، بالعربي والإنجليزي." : "Invitations for weddings, gatherings and everything between, in Arabic and English."}</p></div>
    <nav aria-label={ar ? "روابط المساعدة" : "Help links"}><a href={"/support?lang=" + language}>{ar ? "المساعدة" : "Help & support"}</a><a href={"/privacy?lang=" + language}>{ar ? "الخصوصية" : "Privacy"}</a></nav>
  </footer>;
}

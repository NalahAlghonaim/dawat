import { headers } from "next/headers";
import { AccountShell } from "../components/AccountShell";
import { Icon } from "../components/Icon";

export default async function NotFound() {
  const language = (await headers()).get("x-dawat-language") === "en" ? "en" : "ar";
  const ar = language === "ar";
  return <AccountShell language={language}><section className="page-fallback">
    <span className="fallback-mark"><Icon name="flower" size={36} /></span>
    <p className="eyebrow">404</p><h1>{ar ? "ما لقينا هذه الدعوة" : "This page isn’t available"}</h1>
    <p>{ar ? "قد يكون الرابط غير صحيح أو توقّف نشر الدعوة. راجعوا الرابط مع صاحب الدعوة." : "The link may be incomplete, or the host may have disabled the invitation. Please check the link with them."}</p>
    <a className="primary" href={"/studio?lang=" + language}>{ar ? "العودة للاستوديو" : "Back to the studio"}</a>
  </section></AccountShell>;
}

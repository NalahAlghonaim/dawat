import type { Draft, Language } from "../lib/invitation";

export function ClaudeDesignDetails({
  proof,
  language,
}: {
  proof: NonNullable<Draft["designProof"]>;
  language: Language;
}) {
  const t = (ar: string, en: string) => language === "ar" ? ar : en;
  return (
    <details className="proof">
      <summary>{t("تفاصيل التصميم الأصلي", "Original design details")}</summary>
      <p dir="ltr">{proof.model} · {proof.latencyMs} ms</p>
      <dl className="design-usage">
        <div><dt>{t("رموز إدخال جديدة", "Fresh input tokens")}</dt><dd>{proof.inputTokens}</dd></div>
        <div><dt>{t("رموز إخراج", "Output tokens")}</dt><dd>{proof.outputTokens}</dd></div>
        <div><dt>{t("رموز كتابة الذاكرة المؤقتة", "Cache write tokens")}</dt><dd>{proof.cacheWriteTokens}</dd></div>
        <div><dt>{t("رموز قراءة الذاكرة المؤقتة", "Cache read tokens")}</dt><dd>{proof.cacheReadTokens}</dd></div>
      </dl>
    </details>
  );
}

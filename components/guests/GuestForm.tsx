"use client";
import { useState } from "react";
import { countries, looksLikeEmail, normalisePhone, type GuestDraft } from "../../lib/guest-import";
import type { Language } from "../../lib/invitation";
import { withSignUp } from "../GuestBanner";

// One person. Name is the only thing needed. Email and phone are optional, and the extra fields sit under Advanced.
export function GuestForm({ language, initial, submitLabel, onSubmit, onCancel, children }: {
  language: Language; initial?: Partial<GuestDraft>; submitLabel: string;
  onSubmit: (guest: GuestDraft) => Promise<string | void>; onCancel?: () => void; children?: React.ReactNode;
}) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [country, setCountry] = useState(ar ? "966" : "44");
  const [name, setName] = useState(initial?.full_name ?? "");
  const advancedSet = !!(initial?.prefix || initial?.last_name || initial?.allowed_plus_ones != null
    || (initial?.first_name && initial.first_name !== (initial.full_name ?? "").split(" ")[0]));
  const guessedFirst = name.trim().split(/\s+/)[0] ?? "";
  return <form className="guest-form" noValidate onSubmit={async e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const full = get("name").replace(/\s+/g, " ");
    const first = get("first_name"), last = get("last_name");
    const fullName = full || [first, last].filter(Boolean).join(" ");
    if (!fullName) { setError(t("اكتبوا اسم الضيف.", "Add the guest's name.")); return; }
    const email = get("email").toLowerCase();
    if (email && !looksLikeEmail(email)) { setError(t("الإيميل مو صحيح. صححوه أو خلوه فاضي.", "That email doesn't look right. Fix it or leave it empty.")); return; }
    const phone = get("phone") ? normalisePhone(get("phone"), country) : null;
    if (get("phone") && !phone) { setError(t("رقم الجوال مو صحيح. صححوه أو خلوه فاضي.", "That phone number doesn't look right. Fix it or leave it empty.")); return; }
    const plus = get("plus_ones") === "" ? null : Math.max(0, Math.min(10, Number.parseInt(get("plus_ones"), 10) || 0));
    setBusy(true); setError("");
    const problem = await onSubmit({
      full_name: fullName.slice(0, 160), prefix: get("prefix").slice(0, 40) || null,
      first_name: (first || fullName.split(" ")[0]).slice(0, 80) || null, last_name: last.slice(0, 80) || null,
      email: email || null, phone, allowed_plus_ones: plus,
    }).catch(() => t("ما انحفظ. جرّبوا مرة ثانية.", "Could not save. Try again."));
    setBusy(false);
    if (problem) setError(problem);
  }}>
    <div className="guest-form-main">
      <label className="ctl"><span>{t("الاسم", "Name")}</span><input name="name" required maxLength={160} dir="auto" autoComplete="off" value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="ctl"><span>{t("الإيميل", "Email")} <small>{t("اختياري", "optional")}</small></span><input name="email" type="email" dir="ltr" autoComplete="off" defaultValue={initial?.email ?? ""} /></label>
      <label className="ctl"><span>{t("رقم الجوال", "Phone number")} <small>{t("اختياري", "optional")}</small></span>
        <span className="phone-field"><select aria-label={t("مفتاح الدولة", "Country code")} value={country} onChange={e => setCountry(e.target.value)}>{countries.map(([code, a, e]) => <option key={code} value={code}>{(ar ? a : e) + " +" + code}</option>)}</select>
          <input name="phone" type="tel" dir="ltr" autoComplete="off" defaultValue={initial?.phone ?? ""} /></span></label>
    </div>
    <details className="guest-form-more" open={advancedSet || undefined}>
      <summary>{t("إعدادات متقدمة", "Advanced")}</summary>
      <div>
        <label className="ctl"><span>{t("اللقب", "Title")}</span><input name="prefix" maxLength={40} dir="auto" placeholder={t("مثل د. أو الأستاذ", "Like Dr or Mr")} defaultValue={initial?.prefix ?? ""} /></label>
        <label className="ctl"><span>{t("الاسم الأول", "First name")}</span><input name="first_name" maxLength={80} dir="auto" placeholder={guessedFirst} defaultValue={initial?.first_name && initial.first_name !== (initial.full_name ?? "").split(" ")[0] ? initial.first_name : ""} /></label>
        <label className="ctl"><span>{t("اسم العائلة", "Last name")}</span><input name="last_name" maxLength={80} dir="auto" defaultValue={initial?.last_name ?? ""} /></label>
        <label className="ctl"><span>{t("عدد المرافقين المسموح", "Plus-ones allowed")}</span><input name="plus_ones" type="number" min={0} max={10} inputMode="numeric" placeholder={t("حسب الدعوة", "As the invitation says")} defaultValue={initial?.allowed_plus_ones ?? ""} /></label>
        <p className="panel-hint">{t("الاسم الأول ينأخذ من الاسم تلقائيًا. اللي يبقى فاضي ما يظهر في الدعوة أو الرسالة.", "The first name comes from the name automatically. Anything left empty is left out of the invitation and the message.")}</p>
      </div>
    </details>
    {children}
    <div className="account-actions">
      {onCancel && <button type="button" onClick={onCancel}>{t("إلغاء", "Cancel")}</button>}
      <button className="primary" disabled={busy}>{busy ? t("لحظة…", "Saving…") : submitLabel}</button>
    </div>
    {error && <p className="field-error shake" role="alert">{withSignUp(error)}</p>}
  </form>;
}

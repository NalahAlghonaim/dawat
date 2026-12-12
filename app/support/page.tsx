"use client";
import { useState, type FormEvent } from "react";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import { supabase } from "../../lib/supabase/browser";

export default function Support() {
  const { language, t } = useAccountLanguage();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "nalah.alghonaim@gmail.com";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("message"));
    setBusy(true); setMessage("");
    try {
      const client = supabase();
      const user = await client?.auth.getUser();
      if (!client || !user?.data.user || user.data.user.is_anonymous) {
        setMessage(t("سجّلي الدخول لإرسال طلب دعم.", "Sign in to send a support request."));
        return;
      }
      const result = await client.from("support_requests").insert({ message: text.trim() }).select("id").single();
      if (result.error) throw result.error;
      form.reset();
      setMessage(t("وصل طلبك. رقم الطلب ", "Your request was saved. Reference ") + result.data.id);
    } catch { setMessage(t("تعذّر حفظ الطلب. حاولي مرة أخرى.", "Your request could not be saved. Try again.")); }
    finally { setBusy(false); }
  }
  return <AccountShell language={language}>
    <section className="account-card">
      <h1>{t("المساعدة والدعم", "Help and support")}</h1>
      <p>{t("أرسلي وصف المشكلة وخطوات حدوثها. لا تضعي كلمات مرور أو مفاتيح خدمة.", "Describe the problem and what you were doing. Keep passwords and API keys out of your message.")}</p>
      {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && <a href={"mailto:" + email}>{email}</a>}
      <form onSubmit={submit}>
        <label>{t("رسالتك", "Your message")}<textarea name="message" dir="auto" rows={5} minLength={10} maxLength={2000} required /></label>
        <button className="primary" disabled={busy}>{busy ? t("جارٍ الإرسال…", "Sending…") : t("حفظ طلب دعم", "Submit support request")}</button>
      </form>
      <a href={"/sign-in?lang=" + language}>{t("تسجيل الدخول", "Sign in")}</a>
      <p role="status">{message}</p>
    </section>
  </AccountShell>;
}

"use client";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";

import { signInDestination } from "../../lib/invitation-links";

export default function SignIn() {
  const { language, t } = useAccountLanguage();
  const [signup, setSignup] = useState(false);
  const [guestReturn, setGuestReturn] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const client = supabase();
    if (!client) return;
    let alive = true;
    const params = new URLSearchParams(location.search);
    const lang = params.get("lang") === "en" ? "en" : "ar";
    const destination = signInDestination(location.search, lang);
    if (destination.startsWith("/rsvp/")) setGuestReturn(destination);
    client.auth.getUser().then(({ data: { user } }) => {
      if (alive && user && !user.is_anonymous) location.replace(destination);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase();
    if (!client) {
      setMessage(t("تسجيل الدخول يتوفر بعد توصيل الحسابات. يمكنك تجربة الاستوديو الآن.", "Accounts will be available when connected. You can try the studio now."));
      return;
    }
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const credentials = { email: String(data.get("email")), password: String(data.get("password")) };
      const destination = signInDestination(location.search, language);
      const callback = new URL("/sign-in", location.origin);
      callback.searchParams.set("lang", language);
      callback.searchParams.set("next", destination);
      const result = signup
        ? await client.auth.signUp({ ...credentials, options: { emailRedirectTo: callback.href } })
        : await client.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session) {
        setMessage(t("راجعي بريدك لتأكيد الحساب، ثم سجّلي الدخول هنا.", "Check your email to confirm your account, then sign in here."));
        return;
      }
      location.replace(destination);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : "";
      if (signup && (code === "email_address_not_authorized" || code === "over_email_send_rate_limit")) {
        setMessage(t("تعذّر إرسال رسالة تأكيد الحساب حاليًا. إذا كان لديك حساب مؤكّد، يمكنك الدخول به.", "We couldn’t send a confirmation email. You can still sign in with an existing confirmed account."));
        return;
      }
      setMessage(t("تعذّر تسجيل الدخول. راجعي البيانات وتأكيد البريد ثم جرّبي مرة أخرى.", "Sign-in failed. Check your details and email confirmation, then try again."));
    } finally { setBusy(false); }
  }
  return <AccountShell language={language}>
    <section className="account-card">
      <h1>{signup ? t("حساب جديد", "Create an account") : t("تسجيل الدخول", "Sign in")}</h1>
      <form onSubmit={submit}>
        <label>{t("البريد الإلكتروني", "Email")}<input name="email" type="email" autoComplete="email" dir="ltr" required /></label>
        <label>{t("كلمة المرور", "Password")}<input name="password" type="password" minLength={8} autoComplete={signup ? "new-password" : "current-password"} required /></label>
        <button className="primary" disabled={busy}>{busy ? t("لحظة…", "Please wait…") : signup ? t("إنشاء الحساب", "Create account") : t("دخول", "Sign in")}</button>
      </form>
      <button disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>
        {signup ? t("عندي حساب", "I already have an account") : t("إنشاء حساب جديد", "Create a new account")}
      </button>
      {guestReturn && <a href={guestReturn}>{t("تأكيد الحضور كضيف", "Continue to RSVP as a guest")}</a>}
      <a href={"/?lang=" + language}>{t("تجربة الاستوديو", "Try the studio")}</a>
      <p role="status">{message}</p>
    </section>
  </AccountShell>;
}

"use client";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";

import { signInDestination } from "../../lib/invitation-links";

export default function SignIn() {
  const { language, t } = useAccountLanguage();
  const [email, setEmail] = useState("");
  const [signup, setSignup] = useState(false);
  const [reset, setReset] = useState(false);
  const [recovering, setRecovering] = useState(false);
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
    const recovery = params.get("recovery") === "1";
    setRecovering(recovery);
    if (params.get("signup") === "1") setSignup(true);
    if (destination.startsWith("/rsvp/")) setGuestReturn(destination);
    client.auth.getUser().then(({ data: { user } }) => {
      if (alive && user && !user.is_anonymous && !recovery) location.replace(destination);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase();
    if (!client) {
      setMessage(t("الحسابات مو جاهزة الحين. تقدرون تجربون الاستوديو بدون حساب.", "Accounts will be available when connected. You can try the studio now."));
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
      if (recovering) {
        const { error } = await client.auth.updateUser({ password: credentials.password });
        if (error) throw error;
        location.replace(destination);
        return;
      }
      if (reset) {
        callback.searchParams.set("recovery", "1");
        const { error } = await client.auth.resetPasswordForEmail(credentials.email, { redirectTo: callback.href });
        if (error) throw error;
        setMessage(t("إذا الإيميل مسجّل عندنا، بيوصلك رابط تغيّرون فيه كلمة المرور.", "If this email has an account, you’ll receive a password reset link."));
        return;
      }
      // A guest who makes an account keeps their invitations and guests: the guest session becomes the account.
      const current = signup ? (await client.auth.getUser()).data.user : null;
      if (current?.is_anonymous) {
        callback.searchParams.set("recovery", "1");
        const { error } = await client.auth.updateUser({ email: credentials.email }, { emailRedirectTo: callback.href });
        if (error) throw error;
        sessionStorage.setItem("dawat-upgrade-password", "1");
        setMessage(t("راجعوا بريدكم واضغطوا رابط التأكيد. بعدها تختارون كلمة المرور، وكل شغلكم كضيف يبقى في حسابكم.", "Check your email and open the confirmation link. Then you'll choose your password, and everything you made as a guest stays in your account."));
        return;
      }
      const result = signup
        ? await client.auth.signUp({ ...credentials, options: { emailRedirectTo: callback.href } })
        : await client.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session) {
        setMessage(t("راجعوا بريدك لتأكيد الحساب، ثم سجّلوا الدخول هنا.", "Check your email to confirm your account, then sign in here."));
        return;
      }
      location.replace(destination);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : "";
      if (signup && (code === "email_address_not_authorized" || code === "over_email_send_rate_limit")) {
        setMessage(t("ما قدرنا نرسل إيميل التأكيد الحين. إذا حسابك مؤكد، ادخلوا فيه عادي.", "We couldn’t send a confirmation email. You can still sign in with an existing confirmed account."));
        return;
      }
      setMessage(t("ما ضبط الدخول. راجعوا الإيميل وكلمة المرور، وتأكدوا إنكم أكدتوا إيميلك.", "Sign-in failed. Check your details and email confirmation, then try again."));
    } finally { setBusy(false); }
  }
  return <AccountShell language={language}>
    <section className="account-card auth-card">
      <h1>{recovering ? t("كلمة مرور جديدة", "Set a new password") : reset ? t("استعادة كلمة المرور", "Reset password") : signup ? t("حساب جديد", "Create an account") : t("تسجيل الدخول", "Sign in")}</h1>
      <p className="auth-description">{recovering || reset ? t("خلّينا نرجّع لك الوصول لحسابك.", "Let’s help you get back into your account.") : t("مساحة لتصاميمك، مناسباتك، وضيوفك.", "A space for your designs, occasions, and guests.")}</p>
      <form onSubmit={submit}>
        {!recovering && <label>{t("الإيميل", "Email")}<input name="email" value={email} onChange={event => setEmail(event.target.value)} type="email" autoComplete="email" dir="ltr" required /></label>}
        {!reset && <label>{t("كلمة المرور", "Password")}<input name="password" type="password" minLength={8} autoComplete={signup || recovering ? "new-password" : "current-password"} required /></label>}
        <button className="primary" disabled={busy}>{busy ? t("لحظة…", "Please wait…") : recovering ? t("حفظ كلمة المرور", "Save password") : reset ? t("إرسال رابط الاستعادة", "Send reset link") : signup ? t("إنشاء الحساب", "Create account") : t("دخول", "Sign in")}</button>
      </form>
      {signup && <button disabled={busy || !email.trim()} onClick={async () => {
        setBusy(true); setMessage("");
        try {
          const callback = new URL("/sign-in", location.origin);
          callback.searchParams.set("lang", language);
          callback.searchParams.set("next", signInDestination(location.search, language));
          const result = await supabase()!.auth.resend({ type: "signup", email, options: { emailRedirectTo: callback.href } });
          if (result.error) throw result.error;
          setMessage(t("إذا حسابك ينتظر التأكيد، بيوصلك إيميل جديد.", "If your account is awaiting confirmation, you’ll receive a new email."));
        } catch { setMessage(t("ما قدرنا نرسله الحين. جرّبوا بعد شوي.", "The email could not be resent. Try again later.")); }
        finally { setBusy(false); }
      }}>{t("إعادة إرسال التأكيد", "Resend confirmation email")}</button>}
      {!recovering && <button disabled={busy} onClick={() => { setReset(!reset); setSignup(false); setMessage(""); }}>{reset ? t("العودة للدخول", "Back to sign in") : t("نسيت كلمة المرور؟", "Forgot password?")}</button>}
      {!recovering && !reset && <button disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>
        {signup ? t("عندي حساب", "I already have an account") : t("إنشاء حساب جديد", "Create a new account")}
      </button>}
      {guestReturn && <a href={guestReturn}>{t("تأكيد الحضور كضيف", "Continue to RSVP as a guest")}</a>}
      <a href={"/studio?lang=" + language}>{t("تجربة الاستوديو", "Try the studio")}</a>
      <p role="status">{message}</p>
    </section>
  </AccountShell>;
}

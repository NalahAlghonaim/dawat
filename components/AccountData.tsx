"use client";
import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase/browser";
import { clearDeviceData } from "../lib/drafts";
import type { Language } from "../lib/invitation";

export function AccountData({ email, language }: { email: string; language: Language }) {
  const ar = language === "ar";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("confirmation") !== "DELETE") return;
    setBusy(true); setMessage("");
    try {
      const client = supabase()!;
      const login = await client.auth.signInWithPassword({ email, password: String(form.get("password")) });
      if (login.error) throw login.error;
      const result = await client.rpc("delete_my_account", { p_confirmation: "DELETE" });
      if (result.error) throw result.error;
      await clearDeviceData().catch(() => {});
      await client.auth.signOut({ scope: "local" }).catch(() => {});
      location.replace("/?lang=" + language);
    } catch { setMessage(ar ? "تعذّر الحذف. راجعي كلمة المرور وحاولي مجددًا." : "Deletion failed. Check your password and try again."); }
    finally { setBusy(false); }
  }
  return <details className="account-card account-settings">
    <summary>{ar ? "الحساب والبيانات" : "Account and data"}</summary>
    <p>{ar ? "حذف الحساب يزيل دعواتك ومسوداتك وردود الحضور وطلبات الدعم ويوقف روابطك ويمسح القوالب المحفوظة على هذا الجهاز. لا يمكن التراجع عنه." : "Deleting your account removes your invitations, drafts, replies and support requests, disables your links, and clears saved templates on this device. This cannot be undone."}</p>
    <form onSubmit={remove}>
      <label>{ar ? "كلمة المرور الحالية" : "Current password"}<input name="password" type="password" autoComplete="current-password" required /></label>
      <label>{ar ? "اكتبي DELETE للتأكيد" : "Type DELETE to confirm"}<input name="confirmation" pattern="DELETE" autoComplete="off" required dir="ltr" /></label>
      <button disabled={busy} type="submit">{busy ? (ar ? "جارٍ الحذف…" : "Deleting…") : (ar ? "حذف حسابي وبياناتي نهائيًا" : "Permanently delete my account and data")}</button>
    </form>
    <p role="status">{message}</p>
  </details>;
}

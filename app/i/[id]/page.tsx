"use client";
import { use, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "../../../components/AccountShell";
export default function GuestInvitation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { language, t } = useAccountLanguage();
  const [html, setHtml] = useState("");
  const [title, setTitle] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const client = supabase();
    if (!client) { setFailed(true); return; }
    client.from("invitations").select("title,guest_html").eq("id", id).eq("published", true).single()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setFailed(true);
        else { setTitle(data.title); setHtml(data.guest_html); }
      });
    return () => { alive = false; };
  }, [id]);
  return <AccountShell language={language}>
    {failed ? <p role="alert">{t("الدعوة غير متاحة حاليًا.", "This invitation is currently unavailable.")}</p>
      : html ? <>
        <iframe className="guest-frame" title={title} srcDoc={html} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerPolicy="no-referrer" />
        <a className="primary" href={"/rsvp/" + id + "?lang=" + language}>{t("سأحضر · تأكيد الحضور", "I’ll attend · RSVP")}</a>
      </> : <p role="status">{t("جارٍ فتح الدعوة…", "Opening invitation…")}</p>}
  </AccountShell>;
}

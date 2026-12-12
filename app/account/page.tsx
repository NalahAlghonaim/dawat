"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/browser";
import { loadDraft, saveDraft } from "../../lib/drafts";
import { makeLayers } from "../../lib/render";
import { guestPage } from "../../lib/export";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import type { Draft } from "../../lib/invitation";

type Event = { id: string; title: string; language: string; published: boolean };
type Reply = { invitation_id: string; user_id: string; name: string; attending: boolean };

export default function Account() {
  const { language, t } = useAccountLanguage();
  const [email, setEmail] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function refresh() {
    const client = supabase();
    if (!client) return;
    const { data: { user } } = await client.auth.getUser();
    if (!user || user.is_anonymous) return;
    setEmail(user.email ?? "");
    const result = await client.from("invitations").select("id,title,language,published").eq("host_id", user.id).order("created_at", { ascending: false });
    if (result.error) throw result.error;
    setEvents(result.data ?? []);
    if (result.data?.length) {
      const guests = await client.from("rsvps").select("invitation_id,user_id,name,attending").in("invitation_id", result.data.map(x => x.id));
      if (guests.error) throw guests.error;
      setReplies(guests.data ?? []);
    } else setReplies([]);
  }
  useEffect(() => {
    refresh().catch(() => setMessage(t("تعذّر تحميل الدعوات. جرّبي التحديث.", "Could not load invitations. Try refreshing.")));
  }, [language]);
  async function action(run: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await run(); }
    catch { setMessage(t("تعذّر إتمام الطلب. راجعي الاتصال ثم حاولي مرة أخرى.", "Could not complete this action. Check the connection and try again.")); }
    finally { setBusy(false); }
  }
  async function saveCurrent() {
    const client = supabase()!;
    const draft = await loadDraft();
    if (!draft) { setMessage(t("صمّمي دعوة أولًا في الاستوديو.", "Create an invitation in the studio first.")); return; }
    const inv = draft.invitation;
    const html = await guestPage(inv, await makeLayers(inv)).text();
    const result = await client.rpc("save_invitation", {
      p_title: (inv.facts.title + " · " + inv.facts.names).slice(0, 200),
      p_language: inv.language, p_html: html, p_draft: draft,
    });
    if (result.error) throw result.error;
    await refresh();
    setMessage(t("حُفظت مسودة خاصة في حسابك.", "A private draft was saved to your account."));
  }
  async function publish(event: Event) {
    const client = supabase()!;
    let html: string | undefined;
    if (!event.published) {
      const { data, error } = await client.from("invitation_drafts").select("payload").eq("invitation_id", event.id).single();
      if (error) throw error;
      const draft = data.payload as Draft;
      const url = new URL("/rsvp/" + event.id, location.origin);
      url.searchParams.set("lang", event.language);
      html = await guestPage(draft.invitation, await makeLayers(draft.invitation), url.href).text();
    }
    const result = await client.from("invitations").update({
      published: !event.published, ...(html ? { guest_html: html } : {}),
    }).eq("id", event.id);
    if (result.error) throw result.error;
    await refresh();
  }
  async function restore(id: string) {
    const { data, error } = await supabase()!.from("invitation_drafts").select("payload").eq("invitation_id", id).single();
    if (error) throw error;
    const draft = data.payload as Draft;
    if (draft.version !== 1) throw Error("draft");
    await saveDraft(draft);
    location.assign("/?lang=" + language);
  }
  return <AccountShell language={language}>
    <h1>{t("دعواتي", "My invitations")}</h1>
    {!email ? <section className="account-card">
      <p>{t("احفظي دعواتك وتابعي ردود الضيوف من حسابك.", "Save invitations and track guest replies in your account.")}</p>
      <a className="primary" href={"/sign-in?lang=" + language}>{t("دخول أو إنشاء حساب", "Sign in or create an account")}</a>
      {!supabase() && <p>{t("الحسابات بانتظار توصيل الخدمة. الاستوديو متاح للتجربة.", "Accounts are awaiting connection. The studio is available to try.")}</p>}
    </section> : <>
      <p dir="ltr">{email}</p>
      <div className="account-actions">
        <button className="primary" disabled={busy} onClick={() => action(saveCurrent)}>{t("حفظ مسودة الاستوديو في حسابي", "Save studio draft to my account")}</button>
        <button disabled={busy} onClick={() => action(async () => {
          const { error } = await supabase()!.auth.signOut();
          if (error) throw error;
          setEmail(""); setEvents([]); setReplies([]);
        })}>{t("خروج", "Sign out")}</button>
      </div>
      {!events.length && <p>{t("دعواتك المحفوظة تظهر هنا.", "Your saved invitations will appear here.")}</p>}
      {events.map(event => <section className="account-card" key={event.id}>
        <h2>{event.title}</h2>
        <p>{event.published ? t("الرابط متاح لمن لديه الدعوة.", "Anyone with the invitation link can open it.") : t("مسودة خاصة", "Private draft")}</p>
        <div className="account-actions">
          <button disabled={busy} onClick={() => action(() => restore(event.id))}>{t("تعديل نسخة في الاستوديو", "Edit a copy in the studio")}</button>
          <button disabled={busy} onClick={() => action(() => publish(event))}>{event.published ? t("إيقاف رابط الضيوف", "Disable guest link") : t("نشر رابط للضيوف", "Publish guest link")}</button>
        </div>
        {event.published && <a className="guest-link" href={"/i/" + event.id + "?lang=" + event.language} target="_blank" rel="noreferrer">
          {t("فتح دعوة الضيوف", "Open guest invitation")}
        </a>}
        <h3>{t("ردود الضيوف", "Guest replies")}</h3>
        <ul>{replies.filter(r => r.invitation_id === event.id).map(r => <li key={r.user_id}>
          <bdi>{r.name}</bdi> · {r.attending ? t("سيحضر", "Attending") : t("يعتذر", "Unable to attend")}
        </li>)}</ul>
      </section>)}
    </>}
    <p role="status">{message}</p>
  </AccountShell>;
}

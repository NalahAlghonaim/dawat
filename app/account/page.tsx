"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/browser";
import { loadDraft, saveDraft } from "../../lib/drafts";
import { packCloudDraft, unpackCloudDraft } from "../../lib/cloud-draft";
import { hostedGuestPage } from "../../lib/export";
import { guestPath, whatsAppUrl } from "../../lib/invitation-links";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import { HostReplies } from "../../components/HostReplies";
import type { Language } from "../../lib/invitation";
import "./host.css";

type Event = { id: string; title: string; language: Language; published: boolean };
const pageSize = 12;

export default function Account() {
  const { language, t } = useAccountLanguage();
  const [host, setHost] = useState<{ id: string; email: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    let alive = true;
    async function read() {
      const client = supabase();
      if (!client) { if (alive) setLoaded(true); return; }
      setLoadError(false); setLoaded(false);
      const { data: { user } } = await client.auth.getUser();
      if (!alive) return;
      if (!user || user.is_anonymous) {
        setHost(null); setEvents([]); setTotal(0); setLoaded(true); return;
      }
      setHost({ id: user.id, email: user.email ?? "" });
      const result = await client.from("invitations").select("id,title,language,published", { count: "exact" })
        .eq("host_id", user.id).order("created_at", { ascending: false }).order("id")
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (result.error) throw result.error;
      if (!alive) return;
      if (!result.data.length && page > 0) { setPage(0); return; }
      setEvents(result.data); setTotal(result.count ?? 0); setLoaded(true);
    }
    read().catch(() => { if (alive) { setLoadError(true); setLoaded(true); } });
    return () => { alive = false; };
  }, [revision, page]);
  function refresh() { setRevision(n => n + 1); }
  async function action(run: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage("");
    try { await run(); }
    catch (error) {
      if (error instanceof Error && error.message === "draft-size") {
        setMessage(t("المسودة كبيرة جدًا للحفظ في الحساب. قلّل عدد الصور أو اختر مقطعًا من المكتبة. نسخة الجهاز محفوظة.", "This draft exceeds the account size limit. Remove a reference or choose library audio. Your device copy is still available."));
      } else if (error instanceof Error && error.message === "page-size") {
        setMessage(t("حجم الدعوة يتجاوز حد النشر. اختَر تصميمًا أخف أو صدّر الصفحة من الاستوديو.", "This invitation exceeds the sharing size limit. Use lighter artwork or export the guest page from the studio."));
      } else setMessage(t("تعذّر إتمام الطلب. تحقّق من الاتصال ثم أعد المحاولة.", "Could not complete this action. Check your connection and try again."));
    } finally { setBusy(false); }
  }
  async function saveCurrent() {
    const draft = await loadDraft();
    if (!draft) { setMessage(t("صمّم دعوة أولًا في الاستوديو.", "Create an invitation in the studio first.")); return; }
    const inv = draft.invitation;
    const title = [inv.facts.title, inv.facts.names].filter(Boolean).join(" · ") || (inv.language === "ar" ? "دعوة" : "Invitation");
    const result = await supabase()!.rpc("save_invitation", {
      p_title: title.slice(0, 200), p_language: inv.language, p_html: "", p_draft: await packCloudDraft(draft),
    });
    if (result.error) throw result.error;
    setPage(0); refresh();
    setMessage(t("حُفظت مسودة خاصة في حسابك.", "A private draft was saved to your account."));
  }
  async function storedDraft(id: string) {
    const result = await supabase()!.from("invitation_drafts").select("payload").eq("invitation_id", id).single();
    if (result.error) throw result.error;
    return unpackCloudDraft(result.data.payload);
  }
  async function publish(event: Event) {
    const updates: { published: boolean; guest_html?: string } = { published: !event.published };
    if (updates.published) {
      const draft = await storedDraft(event.id);
      const rsvp = new URL("/rsvp/" + event.id, location.origin);
      rsvp.searchParams.set("lang", event.language);
      updates.guest_html = await hostedGuestPage(draft.invitation, rsvp.href);
    }
    const result = await supabase()!.from("invitations").update(updates)
      .eq("id", event.id).eq("host_id", host!.id).eq("published", event.published).select("id");
    if (result.error) throw result.error;
    refresh();
    if (!result.data?.length) throw Error("changed");
  }
  function shareUrl(event: Event) {
    return new URL(guestPath(event.id, event.language), location.origin).href;
  }
  return <AccountShell language={language}>
    <div className="host-heading"><h1>{t("دعواتي", "My invitations")}</h1>
      {(host || loadError) && <button disabled={busy || !loaded} onClick={refresh}>{t("تحديث", "Refresh")}</button>}
    </div>
    {host && <><p dir="ltr">{host.email}</p><div className="host-actions">
      <button className="primary" disabled={busy} onClick={() => action(saveCurrent)}>{t("حفظ مسودة الاستوديو في حسابي", "Save studio draft to my account")}</button>
      <button disabled={busy} onClick={() => action(async () => {
        const { error } = await supabase()!.auth.signOut();
        if (error) throw error;
        setHost(null); setEvents([]); setTotal(0); setOpen(""); setPage(0); refresh();
      })}>{t("خروج", "Sign out")}</button>
    </div></>}
    <p className="host-notice" role="status">{message}</p>
    {loadError ? <p role="alert">{t("تعذّر تحميل الدعوات. اضغط على تحديث للمحاولة مجددًا.", "Could not load invitations. Select Refresh to try again.")}</p>
      : !loaded ? <p role="status">{t("جارٍ تحميل الدعوات…", "Loading invitations…")}</p>
      : !host ? <section className="account-card">
        <p>{t("احفظ دعواتك وتابع ردود الضيوف من حسابك.", "Save invitations and track guest replies in your account.")}</p>
        <a className="primary" href={"/sign-in?lang=" + language}>{t("دخول أو إنشاء حساب", "Sign in or create an account")}</a>
        {!supabase() && <p>{t("الحسابات بانتظار توصيل الخدمة.", "Accounts are awaiting connection.")}</p>}
      </section> : <div className="host-events">
        {!events.length && <p>{t("لا توجد دعوات محفوظة. احفظ مسودة الاستوديو لتظهر هنا.", "Your invitations will appear here when you save a studio draft.")}</p>}
        {events.map(event => <section className="account-card" key={event.id}>
          <h2 dir="auto">{event.title}</h2>
          <p>{event.published ? t("رابط الضيوف مفعّل", "Guest link is active") : t("مسودة خاصة", "Private draft")}</p>
          <div className="host-actions">
            <button disabled={busy} onClick={() => action(async () => {
              await saveDraft(await storedDraft(event.id)); location.assign("/?lang=" + language);
            })}>{t("تعديل نسخة في الاستوديو", "Edit a studio copy")}</button>
            <button disabled={busy} onClick={() => action(() => publish(event))}>{event.published ? t("إيقاف الرابط", "Disable link") : t("نشر رابط للضيوف", "Publish guest link")}</button>
            {event.published && <>
              <a href={guestPath(event.id, event.language)} target="_blank" rel="noreferrer">{t("فتح الدعوة", "Open invitation")}</a>
              <a className="whatsapp-link" href={whatsAppUrl(event.title, shareUrl(event))} target="_blank" rel="noopener noreferrer">{t("مشاركة عبر واتساب", "Share on WhatsApp")}</a>
            </>}
          </div>
          <button aria-expanded={open === event.id} onClick={() => setOpen(open === event.id ? "" : event.id)}>{t("ردود الضيوف", "Guest replies")}</button>
          {open === event.id && <HostReplies id={event.id} language={language} revision={revision} />}
        </section>)}
        {total > pageSize && <div className="host-actions">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("السابق", "Previous")}</button>
          <span>{page + 1} / {Math.ceil(total / pageSize)}</span>
          <button disabled={(page + 1) * pageSize >= total} onClick={() => setPage(page + 1)}>{t("التالي", "Next")}</button>
        </div>}
      </div>}
  </AccountShell>;
}

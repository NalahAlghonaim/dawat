"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/browser";
import { loadDraft, saveDraft } from "../../lib/drafts";
import { packCloudDraft, unpackCloudDraft } from "../../lib/cloud-draft";
import { hostedGuestPage } from "../../lib/export";
import { guestPath, whatsAppUrl, emailInvitationUrl } from "../../lib/invitation-links";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import { HostRsvpSettings } from "../../components/HostRsvpSettings";
import { AccountData } from "../../components/AccountData";
import { exportGuestCsv } from "../../lib/guest-csv";
import { Icon } from "../../components/Icon";
import { HostReplies } from "../../components/HostReplies";
import type { Language } from "../../lib/invitation";
import "./host.css";

type Event = { id: string; title: string; language: Language; published: boolean };
const pageSize = 12;

export default function Account() {
  const { language, t } = useAccountLanguage();
  const [search, setSearch] = useState("");
  const [queryText, setQueryText] = useState("");
  const [filter, setFilter] = useState<"all" | "live" | "draft">("all");
  useEffect(() => {
    const timer = setTimeout(() => { setPage(0); setQueryText(search.trim()); }, 300);
    return () => clearTimeout(timer);
  }, [search]);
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
      let query = client.from("invitations").select("id,title,language,published", { count: "exact" }).eq("host_id", user.id);
      if (filter !== "all") query = query.eq("published", filter === "live");
      if (queryText) query = query.ilike("title", "%" + queryText.replace(/[\\%_]/g, "\\$&") + "%");
      const result = await query.order("created_at", { ascending: false }).order("id")
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (result.error) throw result.error;
      if (!alive) return;
      if (!result.data.length && page > 0) { setPage(0); return; }
      setEvents(result.data); setTotal(result.count ?? 0); setLoaded(true);
    }
    read().catch(() => { if (alive) { setLoadError(true); setLoaded(true); } });
    return () => { alive = false; };
  }, [revision, page, filter, queryText]);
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
  async function saveCurrent(asNew = false) {
    const draft = await loadDraft();
    if (!draft) { setMessage(t("صمّم دعوة أولًا في الاستوديو.", "Create an invitation in the studio first.")); return; }
    const inv = draft.invitation;
    const title = [inv.facts.title, inv.facts.names].filter(Boolean).join(" · ") || (inv.language === "ar" ? "دعوة" : "Invitation");
    const payload = await packCloudDraft(draft);
    if (!asNew && draft.cloudId && draft.cloudOwner === host!.id) {
      const result = await supabase()!.from("invitation_drafts").update({ payload })
        .eq("invitation_id", draft.cloudId).eq("host_id", host!.id).select("invitation_id").single();
      if (result.error) throw result.error;
    } else {
      const result = await supabase()!.rpc("save_invitation", {
        p_title: title.slice(0, 200), p_language: inv.language, p_html: "", p_draft: payload,
      });
      if (result.error) throw result.error;
      await saveDraft({ ...draft, cloudId: result.data, cloudOwner: host!.id });
    }
    setSearch(""); setFilter("all"); setPage(0); refresh();
    setMessage(t("حُفظت المسودة. لتحديث الرابط المفعّل، اختاري تحديث الدعوة المنشورة.", "Draft changes saved. Use Update live invitation to refresh an active link."));
  }
  async function storedDraft(id: string) {
    const result = await supabase()!.from("invitation_drafts").select("payload").eq("invitation_id", id).single();
    if (result.error) throw result.error;
    return { ...unpackCloudDraft(result.data.payload), cloudId: id, cloudOwner: host!.id };
  }
  async function publish(event: Event, refreshLive = false) {
    const updates: { published: boolean; guest_html?: string; title?: string; language?: Language } = { published: refreshLive || !event.published };
    if (updates.published) {
      const draft = await storedDraft(event.id);
      const rsvp = new URL("/rsvp/" + event.id, location.origin);
      rsvp.searchParams.set("lang", draft.invitation.language);
      updates.language = draft.invitation.language;
      updates.title = [draft.invitation.facts.title, draft.invitation.facts.names].filter(Boolean).join(" · ").slice(0, 200) || event.title;
      updates.guest_html = await hostedGuestPage(draft.invitation, rsvp.href, draft.soundtrack, draft.videoSeconds);
    }
    const result = await supabase()!.from("invitations").update(updates)
      .eq("id", event.id).eq("host_id", host!.id).eq("published", event.published).select("id");
    if (result.error) throw result.error;
    refresh();
    if (!result.data?.length) throw Error("changed");
    setMessage(updates.published ? t("رابط الضيوف جاهز للمشاركة.", "Your guest link is ready to share.") : t("أُوقف رابط الضيوف.", "Guest link disabled."));
  }
  function shareUrl(event: Event) {
    return new URL(guestPath(event.id, event.language), location.origin).href;
  }
  return <AccountShell language={language}>
    <div className="host-heading">
      <div><p className="eyebrow">{t("مساحتك الخاصة", "Your workspace")}</p><h1>{t("دعواتي", "My invitations")}</h1>
        <p className="host-description">{t("صمّمي، شاركي، وتابعي من سيحضر.", "Create, share, and see who’s coming.")}</p></div>
      <a className="primary host-create" href={"/?lang=" + language}>{t("تصميم دعوة", "Create invitation")} <span aria-hidden="true">+</span></a>
    </div>
    {host && <section className="host-draft-bar" aria-label={t("مسودة الاستوديو", "Studio draft")}>
      <div><strong>{t("مسودتك في الاستوديو", "Your studio draft")}</strong><p>{t("احفظي أحدث تعديلاتك في حسابك قبل المشاركة.", "Save your latest edits to your account before sharing.")}</p></div>
      <button className="primary" disabled={busy} onClick={() => action(() => saveCurrent())}>{t("حفظ المسودة", "Save draft")}</button>
      <details className="host-menu"><summary>{t("خيارات", "Options")}</summary><div>
        <button disabled={busy} onClick={() => action(() => saveCurrent(true))}>{t("حفظ كدعوة جديدة", "Save as new invitation")}</button>
        <button disabled={busy} onClick={() => action(async () => {
          const { error } = await supabase()!.auth.signOut();
          if (error) throw error;
          setHost(null); setEvents([]); setTotal(0); setOpen(""); setPage(0); refresh();
        })}>{t("خروج", "Sign out")}</button>
        <small dir="ltr">{host.email}</small>
      </div></details>
    </section>}
    <p className="host-notice" role="status" aria-live="polite">{message || (busy ? t("جارٍ تنفيذ الطلب…", "Working…") : "")}</p>
    {host && <div className="host-browser">
      <label className="host-search"><span className="sr-only">{t("بحث في الدعوات", "Search invitations")}</span><input type="search" value={search} maxLength={100} placeholder={t("ابحثي عن دعوة…", "Find an invitation…")} onChange={event => setSearch(event.target.value)} /></label>
      <div className="host-filters" role="group" aria-label={t("حالة الدعوة", "Invitation status")}>
        {([['all', t("الكل", "All")], ['live', t("منشورة", "Live")], ['draft', t("مسودات", "Drafts")]] as const).map(([key, label]) =>
          <button key={key} aria-pressed={filter === key} onClick={() => { setPage(0); setFilter(key); }}>{label}</button>)}
      </div>
      <button className="host-refresh" disabled={busy || !loaded} onClick={refresh}>{t("تحديث", "Refresh")}</button>
    </div>}
    {loadError ? <div className="host-empty" role="alert"><p>{t("تعذّر تحميل الدعوات. حاولي مجددًا.", "Invitations could not load. Please try again.")}</p><button onClick={refresh}>{t("إعادة المحاولة", "Try again")}</button></div>
      : !loaded ? <div className="host-loading" role="status" aria-live="polite"><span className="host-loading-mark" aria-hidden="true"><Icon name="flower" size={30} /></span>{t("جارٍ تحميل الدعوات…", "Loading invitations…")}</div>
      : !host ? <section className="account-card host-empty">
        <h2>{t("كل دعواتك في مكان واحد", "A home for your invitations")}</h2>
        <p>{t("احفظي تصاميمك وشاركي الروابط وتابعي ردود ضيوفك.", "Save designs, share guest links, and keep track of replies.")}</p>
        <a className="primary" href={"/sign-in?lang=" + language}>{t("دخول أو إنشاء حساب", "Sign in or create an account")}</a>
        {!supabase() && <p>{t("الحسابات بانتظار توصيل الخدمة.", "Accounts are awaiting connection.")}</p>}
      </section> : <>
      <p className="host-result-count" role="status">{total.toLocaleString(language === "ar" ? "ar-SA" : "en")} {t("دعوة", total === 1 ? "invitation" : "invitations")}</p>
      <div className="host-events">
        {!events.length && <div className="host-empty"><h2>{search || filter !== "all" ? t("لا توجد نتائج", "No matching invitations") : t("دعوتك الأولى تبدأ هنا", "Your first invitation starts here")}</h2>
          <p>{search || filter !== "all" ? t("جرّبي كلمة أخرى أو اعرضي كل الدعوات.", "Try another search or show all invitations.") : t("صمّمي دعوة ثم احفظي المسودة لتظهر في حسابك.", "Create an invitation, then save the draft to see it here.")}</p>
          {(search || filter !== "all") && <button onClick={() => { setSearch(""); setFilter("all"); setPage(0); }}>{t("عرض الكل", "Show all")}</button>}
        </div>}
        {events.map(event => <section className="account-card host-event" key={event.id} aria-labelledby={"event-" + event.id}>
          <div className="host-event-heading"><span className="host-event-mark" aria-hidden="true">{event.published ? "↗" : "✧"}</span>
            <div><span className={"host-status " + (event.published ? "is-live" : "")}>{event.published ? t("منشورة", "Live") : t("مسودة خاصة", "Private draft")}</span><h2 id={"event-" + event.id} dir="auto">{event.title}</h2></div></div>
          <div className="host-actions host-event-actions">
            <button className="primary" disabled={busy} onClick={() => action(async () => {
              const current = await loadDraft();
              if (current && !current.sample && current.cloudId !== event.id && !window.confirm(t("فتح هذه الدعوة يستبدل المسودة المفتوحة على الجهاز. هل حفظتِها؟", "Opening this invitation replaces your current device draft. Have you saved it?"))) return;
              await saveDraft(await storedDraft(event.id)); location.assign("/?lang=" + language);
            })}>{t("تعديل الدعوة", "Edit invitation")}</button>
            <button aria-expanded={open === event.id} aria-controls={"replies-" + event.id} onClick={() => setOpen(open === event.id ? "" : event.id)}>{t("الضيوف والردود", "Guests & replies")}</button>
            {event.published ? <a href={guestPath(event.id, event.language)} target="_blank" rel="noreferrer">{t("فتح الدعوة", "View invitation")}</a>
              : <button disabled={busy} onClick={() => action(() => publish(event))}>{t("إنشاء رابط الضيوف", "Create guest link")}</button>}
          </div>
          {event.published && <div className="host-share" aria-label={t("مشاركة الدعوة", "Share invitation")}>
            <span>{t("مشاركة", "Share")}</span>
            <a href={whatsAppUrl(event.title, shareUrl(event))} target="_blank" rel="noopener noreferrer">{t("واتساب", "WhatsApp")}</a>
            <a href={emailInvitationUrl(event.title, shareUrl(event), language)}>{t("بريد إلكتروني", "Email invitation")}</a>
            <button disabled={busy} onClick={() => action(async () => {
              await navigator.clipboard.writeText(shareUrl(event)); setMessage(t("نُسخ الرابط.", "Link copied."));
            })}>{t("نسخ الرابط", "Copy link")}</button>
          </div>}
          {open === event.id && <div id={"replies-" + event.id} className="host-guest-panel">
            <HostReplies id={event.id} language={language} revision={revision} />
            <button disabled={busy} onClick={() => action(() => exportGuestCsv(event.id))}>{t("تحميل قائمة الضيوف CSV", "Download guest list CSV")}</button>
            <details className="host-rsvp-settings"><summary>{t("إعدادات الردود", "RSVP settings")}</summary><HostRsvpSettings id={event.id} language={language} onSaved={refresh} /></details>
          </div>}
          <details className="delete-invitation"><summary>{t("خيارات الدعوة", "Invitation options")}</summary>
            {event.published && <div className="host-actions"><button disabled={busy} onClick={() => action(() => publish(event, true))}>{t("تحديث الدعوة المنشورة", "Update live invitation")}</button>
              <button disabled={busy} onClick={() => action(() => publish(event))}>{t("إيقاف رابط الضيوف", "Disable guest link")}</button></div>}
            <p>{t("حذف الدعوة يزيل المسودة والردود ويوقف الرابط نهائيًا.", "Deleting removes this invitation, its draft and replies, and disables the link permanently.")}</p>
            <button className="danger-action" disabled={busy} onClick={() => {
              if (!window.confirm(t("حذف الدعوة وردودها نهائيًا؟", "Permanently delete this invitation and its replies?"))) return;
              void action(async () => {
                const { error } = await supabase()!.rpc("delete_my_invitation", { p_invitation: event.id });
                if (error) throw error;
                refresh();
              });
            }}>{t("حذف الدعوة", "Delete invitation")}</button>
          </details>
        </section>)}
      </div>
      {total > pageSize && <nav className="host-pagination" aria-label={t("صفحات الدعوات", "Invitation pages")}>
        <button disabled={page === 0 || busy} onClick={() => setPage(page - 1)}>{t("السابق", "Previous")}</button>
        <span>{page + 1} / {Math.ceil(total / pageSize)}</span>
        <button disabled={(page + 1) * pageSize >= total || busy} onClick={() => setPage(page + 1)}>{t("التالي", "Next")}</button>
      </nav>}
    </>}
    {host && <AccountData email={host.email} language={language} />}
  </AccountShell>;
}

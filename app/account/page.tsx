"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase/browser";
import { loadDraft, saveDraft } from "../../lib/drafts";
import { packCloudDraft, unpackCloudDraft } from "../../lib/cloud-draft";
import { hostedGuestPage } from "../../lib/export";
import { guestPath, emailInvitationUrl } from "../../lib/invitation-links";
import { shareOrigin } from "../../lib/site";
import { GuestList } from "../../components/GuestList";
import { WhatsAppShare } from "../../components/WhatsAppShare";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import { HostRsvpSettings } from "../../components/HostRsvpSettings";
import { AccountData } from "../../components/AccountData";
import { exportGuestCsv } from "../../lib/guest-csv";
import { Icon } from "../../components/Icon";
import { GuestBanner } from "../../components/GuestBanner";
import { withSignUp } from "../../components/GuestBanner";
import { currentHost, guestLimitText, isGuestLimit } from "../../lib/guest-session";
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
  const [host, setHost] = useState<{ id: string; email: string; guest: boolean } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");
  const [loadError, setLoadError] = useState(false);
  // The studio's "save and send" link lands here with send=1: save the device draft and open its guest list.
  const [sendRequested, setSendRequested] = useState(false);
  const [focus, setFocus] = useState("");
  const autoSaved = useRef(false);
  useEffect(() => { setSendRequested(new URLSearchParams(location.search).get("send") === "1"); }, []);
  useEffect(() => {
    let alive = true;
    async function read() {
      const client = supabase();
      if (!client) { if (alive) setLoaded(true); return; }
      setLoadError(false); setLoaded(false);
      const user = await currentHost(sessionStorage.getItem("dawat-signed-out") !== "1");
      if (!alive) return;
      if (!user) {
        setHost(null); setEvents([]); setTotal(0); setLoaded(true); return;
      }
      setHost(user);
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
      console.error(error);
      const code = error && typeof error === "object" && "code" in error ? String(error.code ?? "") : "";
      const text = error && typeof error === "object" && "message" in error ? String(error.message ?? "") : "";
      if (isGuestLimit(error)) {
        setMessage(guestLimitText(language === "ar"));
      } else if (code === "PGRST301" || code === "42501" || /jwt|expired|not authenticated/i.test(text)) {
        setMessage(t("انتهت جلستكم. سجّلوا دخولكم من جديد وجرّبوا مرة ثانية.", "Your session has ended. Sign in again and try once more."));
      } else if (error instanceof Error && error.message === "draft-size") {
        setMessage(t("المسودة كبيرة على الحساب. خففوا الصور أو اختاروا مقطع من المكتبة. نسختك على الجهاز محفوظة.", "This draft exceeds the account size limit. Remove a reference or choose library audio. Your device copy is still available."));
      } else if (error instanceof Error && error.message === "page-size") {
        setMessage(t("الدعوة أكبر من حد النشر. اختاروا تصميم أخف أو حمّلوا الصفحة من الاستوديو.", "This invitation exceeds the sharing size limit. Use lighter artwork or export the guest page from the studio."));
      } else setMessage(t("ما ضبط الطلب. تأكدوا من النت وجرّبوا مرة ثانية.", "Could not complete this action. Check your connection and try again.") + (code ? " (" + code + ")" : ""));
    } finally { setBusy(false); }
  }
  async function saveCurrent(asNew = false): Promise<string> {
    const draft = await loadDraft();
    if (!draft) { setMessage(t("صمّموا دعوة أولًا في الاستوديو.", "Create an invitation in the studio first.")); return ""; }
    const inv = draft.invitation;
    const title = [inv.facts.title, inv.facts.names].filter(Boolean).join(" · ") || (inv.language === "ar" ? "دعوة" : "Invitation");
    const payload = await packCloudDraft(draft);
    let id = "";
    if (!asNew && draft.cloudId && draft.cloudOwner === host!.id) {
      const result = await supabase()!.from("invitation_drafts").update({ payload })
        .eq("invitation_id", draft.cloudId).eq("host_id", host!.id).select("invitation_id");
      if (result.error) throw result.error;
      // If that saved copy was deleted, the draft is saved again as a new invitation below.
      if (result.data.length) id = draft.cloudId;
    }
    if (!id) {
      const result = await supabase()!.rpc("save_invitation", {
        p_title: title.slice(0, 200), p_language: inv.language, p_html: "", p_draft: payload,
      });
      if (result.error) throw result.error;
      id = String(result.data);
      await saveDraft({ ...draft, cloudId: id, cloudOwner: host!.id });
    }
    setSearch(""); setFilter("all"); setPage(0); refresh();
    setMessage(t("انحفظت المسودة. عشان يتحدّث الرابط عند ضيوفكم، اضغطوا «تحديث الدعوة المنشورة».", "Draft changes saved. Use Update live invitation to refresh an active link."));
    return id;
  }
  useEffect(() => {
    if (!sendRequested || !loaded || !host || autoSaved.current) return;
    autoSaved.current = true;
    const url = new URL(location.href);
    url.searchParams.delete("send");
    history.replaceState(history.state, "", url);
    void action(async () => {
      const id = await saveCurrent();
      if (!id) return;
      setOpen(id); setFocus(id);
      setMessage(t("انحفظت دعوتكم. أضيفوا ضيوفكم تحت وأرسلوا لهم.", "Your invitation is saved. Add your guests below and send it."));
    });
  }, [sendRequested, loaded, host]);
  useEffect(() => {
    if (!focus || !events.some(event => event.id === focus)) return;
    document.getElementById("event-" + focus)?.closest("section")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    setFocus("");
  }, [events, focus]);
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
    return new URL(guestPath(event.id, event.language), shareOrigin()).href;
  }
  return <AccountShell language={language}>
    <div className="host-heading">
      <div><p className="eyebrow">{t("مساحتك الخاصة", "Your workspace")}</p><h1>{t("دعواتي", "My invitations")}</h1>
        <p className="host-description">{t("صمّموا، أرسلوا لضيوفكم، وتابعوا مين بيحضر.", "Design, send to your guests, and see who’s coming.")}</p></div>
      <a className="primary host-create" href={"/studio?lang=" + language}>{t("تصميم دعوة", "Create invitation")} <span aria-hidden="true">+</span></a>
    </div>
    {host && <section className="host-draft-bar" aria-label={t("مسودة الاستوديو", "Studio draft")}>
      <div><strong>{t("مسودتك في الاستوديو", "Your studio draft")}</strong><p>{t("احفظوا أحدث تعديلاتك في حسابك قبل المشاركة.", "Save your latest edits to your account before sharing.")}</p></div>
      <button className="primary" disabled={busy} onClick={() => action(async () => { await saveCurrent(); })}>{t("حفظ المسودة", "Save draft")}</button>
      <details className="host-menu"><summary>{t("خيارات", "Options")}</summary><div>
        <button disabled={busy} onClick={() => action(async () => { await saveCurrent(true); })}>{t("حفظ كدعوة جديدة", "Save as new invitation")}</button>
        {host.guest ? <a href={"/sign-in?lang=" + language + "&signup=1"}>{t("سوّوا حساب واحفظوا شغلكم", "Create an account to keep your work")}</a>
        : <button disabled={busy} onClick={() => action(async () => {
          const { error } = await supabase()!.auth.signOut();
          if (error) throw error;
          sessionStorage.setItem("dawat-signed-out", "1");
          setHost(null); setEvents([]); setTotal(0); setOpen(""); setPage(0); refresh();
        })}>{t("خروج", "Sign out")}</button>}
        <small dir="ltr">{host.email}</small>
      </div></details>
    </section>}
    {host?.guest && <GuestBanner language={language} />}
    <p className="host-notice" role="status" aria-live="polite">{message ? withSignUp(message) : busy ? t("لحظة…", "Working…") : ""}</p>
    {host && <div className="host-browser">
      <label className="host-search"><span className="sr-only">{t("بحث في الدعوات", "Search invitations")}</span><input type="search" value={search} maxLength={100} placeholder={t("ابحثوا عن دعوة…", "Find an invitation…")} onChange={event => setSearch(event.target.value)} /></label>
      <div className="host-filters" role="group" aria-label={t("حالة الدعوة", "Invitation status")}>
        {([['all', t("الكل", "All")], ['live', t("منشورة", "Live")], ['draft', t("مسودات", "Drafts")]] as const).map(([key, label]) =>
          <button key={key} aria-pressed={filter === key} onClick={() => { setPage(0); setFilter(key); }}>{label}</button>)}
      </div>
      <button className="host-refresh" disabled={busy || !loaded} onClick={refresh}>{t("تحديث", "Refresh")}</button>
    </div>}
    {loadError ? <div className="host-empty" role="alert"><p>{t("ما قدرنا نجيب دعواتك. جرّبوا مرة ثانية.", "Invitations could not load. Please try again.")}</p><button onClick={refresh}>{t("إعادة المحاولة", "Try again")}</button></div>
      : !loaded ? <div className="host-loading" role="status" aria-live="polite"><span className="host-loading-mark" aria-hidden="true"><Icon name="flower" size={30} /></span>{t("نجيب دعواتك…", "Loading invitations…")}</div>
      : !host ? <section className="account-card host-empty">
        <h2>{t("كل دعواتك في مكان واحد", "A home for your invitations")}</h2>
        <p>{t("احفظوا تصاميمك وشاركوا الروابط وتابعوا ردود ضيوفك.", "Save designs, share guest links, and keep track of replies.")}</p>
        <button className="primary" onClick={() => { sessionStorage.removeItem("dawat-signed-out"); refresh(); }}>{t("جرّبوا كضيف بدون حساب", "Try it as a guest, no account needed")}</button>
        <a href={"/sign-in?lang=" + language + (sendRequested ? "&next=" + encodeURIComponent("/account?send=1&lang=" + language) : "")}>{t("دخول أو إنشاء حساب", "Sign in or create an account")}</a>
        {!supabase() && <p>{t("الحسابات مو جاهزة الحين.", "Accounts are awaiting connection.")}</p>}
      </section> : <>
      <p className="host-result-count" role="status">{total.toLocaleString(language === "ar" ? "ar-SA" : "en")} {t("دعوة", total === 1 ? "invitation" : "invitations")}</p>
      <div className="host-events">
        {!events.length && <div className="host-empty"><h2>{search || filter !== "all" ? t("لا توجد نتائج", "No matching invitations") : t("دعوتك الأولى تبدأ هنا", "Your first invitation starts here")}</h2>
          <p>{search || filter !== "all" ? t("جرّبوا كلمة ثانية أو اعرضوا كل الدعوات.", "Try another search or show all invitations.") : t("صمّموا دعوة ثم احفظوا المسودة لتظهر في حسابك.", "Create an invitation, then save the draft to see it here.")}</p>
          {(search || filter !== "all") && <button onClick={() => { setSearch(""); setFilter("all"); setPage(0); }}>{t("عرض الكل", "Show all")}</button>}
        </div>}
        {events.map(event => <section className="account-card host-event" key={event.id} aria-labelledby={"event-" + event.id}>
          <div className="host-event-heading"><span className={"host-event-mark" + (event.published ? " is-live" : "")} aria-hidden="true">{Array.from(event.title.trim())[0] ?? "د"}</span>
            <div><span className={"host-status " + (event.published ? "is-live" : "")}>{event.published ? t("منشورة", "Live") : t("مسودة خاصة", "Private draft")}</span><h2 id={"event-" + event.id} dir="auto">{event.title}</h2></div></div>
          <div className="host-actions host-event-actions">
            <button className="primary" disabled={busy} onClick={() => action(async () => {
              const current = await loadDraft();
              if (current && !current.sample && current.cloudId !== event.id && !window.confirm(t("فتح هذه الدعوة يستبدل المسودة المفتوحة على الجهاز. حفظتوها؟", "Opening this invitation replaces your current device draft. Have you saved it?"))) return;
              await saveDraft(await storedDraft(event.id)); location.assign("/studio?lang=" + language);
            })}>{t("تعديل الدعوة", "Edit invitation")}</button>
            <button aria-expanded={open === event.id} aria-controls={"replies-" + event.id} onClick={() => setOpen(open === event.id ? "" : event.id)}>{t("الضيوف والإرسال", "Guests & sending")}</button>
            {event.published ? <a href={guestPath(event.id, event.language)} target="_blank" rel="noreferrer">{t("فتح الدعوة", "View invitation")}</a>
              : <button disabled={busy} onClick={() => action(() => publish(event))}>{t("إنشاء رابط الضيوف", "Create guest link")}</button>}
          </div>
          {event.published && <div className="host-share" aria-label={t("مشاركة الدعوة", "Share invitation")}>
            <span>{t("مشاركة", "Share")}</span>
            <WhatsAppShare title={event.title} url={shareUrl(event)} language={event.language} ui={language} />
            <a href={emailInvitationUrl(event.title, shareUrl(event), language)}>{t("بريد إلكتروني", "Email invitation")}</a>
            <button disabled={busy} onClick={() => action(async () => {
              await navigator.clipboard.writeText(shareUrl(event)); setMessage(t("نُسخ الرابط.", "Link copied."));
              setCopied(event.id); setTimeout(() => setCopied(current => current === event.id ? "" : current), 1800);
            })}><span key={copied === event.id ? "done" : "idle"} className="swap">{copied === event.id ? t("نُسخ", "Copied") : t("نسخ الرابط", "Copy link")}</span></button>
          </div>}
          {open === event.id && <div id={"replies-" + event.id} className="host-guest-panel">
            <GuestList event={event} language={language} onPublish={() => void action(() => publish(event))} />
            <button disabled={busy} onClick={() => action(() => exportGuestCsv(event.id))}>{t("تحميل قائمة الضيوف CSV", "Download guest list CSV")}</button>
            <details className="host-rsvp-settings"><summary>{t("إعدادات الردود", "RSVP settings")}</summary><HostRsvpSettings id={event.id} language={language} onSaved={refresh} /></details>
          </div>}
          <details className="delete-invitation"><summary>{t("خيارات الدعوة", "Invitation options")}</summary>
            {event.published && <div className="host-actions"><button disabled={busy} onClick={() => action(() => publish(event, true))}>{t("تحديث الدعوة المنشورة", "Update live invitation")}</button>
              <button disabled={busy} onClick={() => action(() => publish(event))}>{t("إيقاف رابط الضيوف", "Disable guest link")}</button></div>}
            <p>{t("إذا حذفتوا الدعوة تنحذف مسودتها وردودها ويوقف رابطها، وما نقدر نرجعها.", "Deleting removes this invitation, its draft and replies, and disables the link permanently.")}</p>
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
    {host && !host.guest && <AccountData email={host.email} language={language} />}
  </AccountShell>;
}

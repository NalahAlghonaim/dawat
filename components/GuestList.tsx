"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabase/browser";
import { fillMerge, guestValues, mergeLabels } from "../lib/merge";
import { isLocalLink, personalPath, shareOrigin, whatsAppLink } from "../lib/site";
import { planSend, type Channel, type Entry, type InvitedGuest, type Plan, type Source } from "../lib/audience";
import type { GuestDraft } from "../lib/guest-import";
import type { Language } from "../lib/invitation";
import { readGuestBook, type GuestListRow, type ListGuest } from "./guests/GuestBook";
import { GuestForm } from "./guests/GuestForm";
import { Icon } from "./Icon";
import { withSignUp } from "./GuestBanner";
import { guestLimitText, isGuestLimit } from "../lib/guest-session";

export type Guest = InvitedGuest & {
  token: string; sent_via: string | null; send_error: string | null; contact_id: string | null;
  opened_at: string | null; attending: boolean | null; plus_ones: number; replied_at: string | null;
};
type SharedReply = { user_id: string; name: string; attending: boolean; plus_ones: number; updated_at: string };
type Event = { id: string; title: string; language: Language; published: boolean };
const columns = "id,token,contact_id,prefix,full_name,first_name,last_name,email,phone,allowed_plus_ones,sent_via,sent_at,send_error,opened_at,attending,plus_ones,replied_at";

export function defaultMessage(language: Language, title: string, personal = true) {
  return language === "ar"
    ? (personal ? "أهلًا {first_name}\n" : "") + "يسعدنا تشريفكم في " + title + "\nالدعوة وتأكيد الحضور من هنا\n{link}"
    : (personal ? "Hi {first_name},\n" : "") + "We would love you to join us for " + title + ".\nYour invitation and RSVP\n{link}";
}
export const defaultSubject = (language: Language, title: string) => language === "ar" ? "دعوة " + title : "You're invited: " + title;

// Arabic counts: ضيف for one and eleven up, ضيوف for two to ten.
export const guestWord = (n: number, ar: boolean) => ar ? (n >= 2 && n <= 10 ? "ضيوف" : "ضيف") : n === 1 ? "guest" : "guests";
const number = (n: number, ar: boolean) => n.toLocaleString(ar ? "ar-SA" : "en-GB");
const andList = (items: string[], ar: boolean, max = 4) => {
  const shown = items.slice(0, max), more = items.length - shown.length;
  const joined = shown.join(ar ? "، " : ", ");
  return more > 0 ? joined + (ar ? " و" + number(more, true) + " غيرهم" : " and " + more + " more") : joined;
};

export function Count({ value, label, ar = false }: { value: number; label: string; ar?: boolean }) {
  return <div className="stat"><b key={value} className="pop-in">{number(value, ar)}</b><span>{label}</span></div>;
}

export function SuccessCheck({ label }: { label: string }) {
  return <p className="success-check" role="status"><svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><circle cx="12" cy="12" r="10" /><path d="M7 12.5l3.2 3.2L17 9" /></svg>{label}</p>;
}

const fullLabel = (g: { prefix: string | null; full_name: string }) => [g.prefix, g.full_name].filter(Boolean).join(" ");

export function GuestList({ event, language, onPublish }: { event: Event; language: Language; onPublish: () => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [guests, setGuests] = useState<Guest[]>([]);
  const [shared, setShared] = useState<SharedReply[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed" | "missing">("loading");
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<"" | "add" | "send">("");
  const [filter, setFilter] = useState<"all" | "yes" | "no" | "waiting" | "shared">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [note, setNote] = useState("");
  const [available, setAvailable] = useState({ email: false, whatsapp: false });
  useEffect(() => { fetch("/api/send").then(r => r.json()).then(setAvailable).catch(() => {}); }, []);
  useEffect(() => {
    let alive = true;
    async function read() {
      const client = supabase();
      if (!client) throw Error("connection");
      const [result, replies] = await Promise.all([
        client.from("guests").select(columns).eq("invitation_id", event.id).order("created_at").order("id").limit(2000),
        client.from("rsvps").select("user_id,name,attending,plus_ones,updated_at").eq("invitation_id", event.id).order("updated_at", { ascending: false }).limit(2000),
      ]);
      if (!alive) return;
      if (result.error) { setState(/42P01|PGRST205|42703/.test(result.error.code ?? "") ? "missing" : "failed"); return; }
      setGuests(result.data as Guest[]); setShared(replies.error ? [] : replies.data as SharedReply[]); setState("ready");
    }
    read().catch(() => { if (alive) setState("failed"); });
    return () => { alive = false; };
  }, [event.id, revision]);
  const reload = () => setRevision(n => n + 1);
  const link = (guest: Guest) => shareOrigin() + personalPath(guest.token);
  const totals = useMemo(() => ({
    listed: guests.length,
    sent: guests.filter(g => g.sent_at).length,
    opened: guests.filter(g => g.opened_at).length,
    coming: guests.filter(g => g.attending).reduce((n, g) => n + 1 + g.plus_ones, 0) + shared.filter(r => r.attending).reduce((n, r) => n + 1 + r.plus_ones, 0),
    declined: guests.filter(g => g.replied_at && !g.attending).length + shared.filter(r => !r.attending).length,
  }), [guests, shared]);
  type Row = { kind: "guest"; guest: Guest } | { kind: "shared"; reply: SharedReply };
  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const list: Row[] = filter === "shared" ? [] : guests.filter(g =>
      (filter === "all" || (filter === "yes" ? g.attending : filter === "no" ? g.replied_at && !g.attending : !g.replied_at))
      && (!q || [g.full_name, g.email, g.phone].some(v => v?.toLowerCase().includes(q)))).map(guest => ({ kind: "guest" as const, guest }));
    if (filter !== "waiting") list.push(...shared.filter(r => (filter === "all" || filter === "shared" || (filter === "yes" ? r.attending : !r.attending))
      && (!q || r.name.toLowerCase().includes(q))).map(reply => ({ kind: "shared" as const, reply })));
    return list;
  }, [guests, shared, filter, query]);
  const pageSize = 30;
  if (state === "missing") return <p className="guest-warning" role="alert">{t("قائمة الضيوف تحتاج تحديث قاعدة البيانات. شغّلوا ملف الترحيل الجديد في Supabase.", "The guest list needs the new database update. Run the latest migration in Supabase.")}</p>;
  if (state === "failed") return <p role="alert">{t("ما قدرنا نجيب الضيوف. جرّبوا مرة ثانية.", "Guests could not load. Please try again.")} <button onClick={reload}>{t("إعادة المحاولة", "Try again")}</button></p>;
  function status(guest: Guest) {
    if (guest.replied_at) return guest.attending
      ? [t("بيحضر", "Coming") + (guest.plus_ones ? " +" + guest.plus_ones : ""), "is-yes"]
      : [t("اعتذر", "Declined"), "is-no"];
    if (guest.send_error) return [t("ما وصل", "Not delivered"), "is-error"];
    if (guest.opened_at) return [t("فتح الدعوة", "Opened"), "is-open"];
    if (guest.sent_at) return [guest.sent_via === "email" ? t("انرسل بالإيميل", "Emailed") : guest.sent_via === "manual" ? t("انرسل الرابط", "Link shared") : t("انرسل واتساب", "Sent on WhatsApp"), "is-sent"];
    return [t("ما انرسل", "Not sent"), ""];
  }
  async function remove(guest: Guest) {
    if (!window.confirm(t("نحذف " + guest.full_name + " من هذي الدعوة؟ رابطه الخاص يوقف.", "Remove " + guest.full_name + " from this invitation? Their personal link stops working."))) return;
    const { error } = await supabase()!.from("guests").delete().eq("id", guest.id);
    if (error) setNote(t("ما انحذف. جرّبوا مرة ثانية.", "Could not remove. Try again.")); else reload();
  }
  async function clearAll() {
    if (!window.confirm(t("نحذف كل الضيوف (" + number(guests.length, true) + ") من هذي الدعوة مع روابطهم الخاصة وردودهم؟ قوائم الضيوف نفسها تبقى.", "Remove all " + guests.length + " guests from this invitation with their personal links and replies? Your guest lists stay."))) return;
    const { error } = await supabase()!.from("guests").delete().eq("invitation_id", event.id);
    if (error) setNote(t("ما انحذفت القائمة. جرّبوا مرة ثانية.", "Could not delete the list. Try again.")); else { setNote(t("انحذف الضيوف من الدعوة.", "Guests removed from this invitation.")); reload(); }
  }
  async function addOne(draft: GuestDraft) {
    const { error } = await supabase()!.from("guests").insert({ ...draft, invitation_id: event.id });
    if (error) return isGuestLimit(error) ? guestLimitText(ar) : /guest_limit/.test(error.message) ? t("الحد ٢٠٠٠ ضيف لكل دعوة.", "Each invitation can have up to 2,000 guests.") : t("ما انضاف. جرّبوا مرة ثانية.", "Could not add this guest. Try again.");
    setMode(""); setNote(t("انضاف " + draft.full_name + ".", draft.full_name + " added.")); reload();
  }
  const filters = [
    ["all", t("الكل", "All"), guests.length + shared.length],
    ["yes", t("بيحضرون", "Coming"), guests.filter(g => g.attending).length + shared.filter(r => r.attending).length],
    ["no", t("اعتذروا", "Declined"), totals.declined],
    ["waiting", t("ما ردّوا", "No reply"), guests.filter(g => !g.replied_at).length],
    ...(shared.length ? [["shared", t("من الرابط العام", "Shared link"), shared.length]] : []),
  ] as [typeof filter, string, number][];
  return <section className="guest-list" aria-label={t("ضيوف الدعوة", "Invitation guests")}>
    <div className="guest-stats">
      <Count ar={ar} value={totals.listed} label={t("مدعو", "Invited")} />
      <Count ar={ar} value={totals.sent} label={t("انرسلت لهم", "Sent")} />
      <Count ar={ar} value={totals.opened} label={t("فتحوها", "Opened")} />
      <Count ar={ar} value={totals.coming} label={t("حاضرين مع المرافقين", "Coming, with plus-ones")} />
    </div>
    <div className="guest-tools" role="group" aria-label={t("أدوات القائمة", "List tools")}>
      <button className="primary" aria-expanded={mode === "send"} onClick={() => setMode(mode === "send" ? "" : "send")}><Icon name="send" size={16} />{t("أرسلوا الدعوات", "Send invitations")}</button>
      <button aria-expanded={mode === "add"} onClick={() => setMode(mode === "add" ? "" : "add")}><Icon name="plus" size={16} />{t("إضافة ضيف", "Add a guest")}</button>
      <a className="button" href={"/guests?lang=" + language}><Icon name="users" size={16} />{t("قوائم الضيوف", "Guest lists")}</a>
    </div>
    {note && <p className="host-notice" role="status">{withSignUp(note)}</p>}
    {mode === "add" && <GuestForm language={language} submitLabel={t("إضافة للدعوة", "Add to invitation")} onCancel={() => setMode("")} onSubmit={addOne} />}
    {mode === "send" && (event.published
      ? <SendPanel event={event} language={language} guests={guests} available={available} onChanged={reload} />
      : <div className="guest-warning"><p>{t("قبل الإرسال، فعّلوا رابط الضيوف للدعوة.", "Before sending, turn on the guest link for this invitation.")}</p><button className="primary" onClick={onPublish}>{t("إنشاء رابط الضيوف", "Create guest link")}</button></div>)}
    {guests.length + shared.length > 0 ? <>
      <div className="reply-filters" role="group" aria-label={t("تصفية الضيوف", "Filter guests")}>
        {filters.map(([key, label, count]) => <button key={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setPage(0); }}>{label} · {number(count, ar)}</button>)}
      </div>
      {guests.length + shared.length > 8 && <label className="host-search"><span className="sr-only">{t("بحث في الضيوف", "Search guests")}</span><input type="search" value={query} placeholder={t("ابحثوا باسم أو رقم…", "Find a name, email or number…")} onChange={e => { setQuery(e.target.value); setPage(0); }} /></label>}
      {!rows.length ? <p className="panel-hint">{t("ما فيه أحد بهذا الاختيار.", "Nobody matches this filter.")}</p> : <ul className="guest-rows">
        {rows.slice(page * pageSize, (page + 1) * pageSize).map(row => {
          if (row.kind === "shared") {
            const r = row.reply;
            return <li key={"r" + r.user_id}>
              <div className="guest-who"><bdi>{r.name}</bdi><small>{t("ردّ من الرابط العام", "Replied on the shared link")}</small></div>
              <span className={"guest-status " + (r.attending ? "is-yes" : "is-no")}>{r.attending ? t("بيحضر", "Coming") + (r.plus_ones ? " +" + r.plus_ones : "") : t("اعتذر", "Declined")}</span>
              <span />
            </li>;
          }
          const guest = row.guest, [label, tone] = status(guest);
          return <li key={guest.id}>
            <div className="guest-who"><bdi>{fullLabel(guest)}</bdi><small dir="ltr">{[guest.email, guest.phone].filter(Boolean).join(" · ") || t("الرابط فقط", "Link only")}</small></div>
            <span className={"guest-status " + tone} title={guest.send_error ?? undefined}>{label}</span>
            <div className="guest-actions">
              <button onClick={async () => { await navigator.clipboard.writeText(link(guest)); setNote(t("نُسخ رابط " + guest.full_name + ".", "Copied " + guest.full_name + "'s link.")); }} aria-label={t("نسخ الرابط الشخصي لـ ", "Copy personal link for ") + guest.full_name}><Icon name="link" size={15} /></button>
              <a href={whatsAppLink(fillMerge(defaultMessage(language, event.title), guestValues({ prefix: guest.prefix, first_name: guest.first_name, last_name: guest.last_name, name: guest.full_name })).replace(/\{link\}/g, link(guest)), guest.phone ?? undefined)} target="_blank" rel="noopener noreferrer" aria-label={t("واتساب لـ ", "WhatsApp ") + guest.full_name}><Icon name="chat" size={15} /></a>
              <button onClick={() => void remove(guest)} aria-label={t("حذف ", "Remove ") + guest.full_name}><Icon name="trash" size={15} /></button>
            </div>
          </li>;
        })}
      </ul>}
      {rows.length > pageSize && <div className="account-actions">
        <button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("السابق", "Previous")}</button>
        <span>{number(page + 1, ar)} / {number(Math.ceil(rows.length / pageSize), ar)}</span>
        <button disabled={(page + 1) * pageSize >= rows.length} onClick={() => setPage(page + 1)}>{t("التالي", "Next")}</button>
      </div>}
      {guests.length > 0 && <details className="guest-danger"><summary>{t("خيارات القائمة", "List options")}</summary>
        <p>{t("بعد المناسبة تقدرون تشيلون كل الضيوف من هذي الدعوة مع روابطهم الخاصة. قوائم الضيوف تبقى.", "After the event you can remove everyone from this invitation with their personal links. Your guest lists stay.")}</p>
        <button className="danger-action" onClick={() => void clearAll()}>{t("حذف ضيوف الدعوة", "Remove all guests from this invitation")}</button>
      </details>}
    </> : state === "ready" && mode === "" && <div className="guest-empty">
      <p>{t("اختاروا قائمة أو أكثر من قوائم ضيوفكم وأرسلوا لهم. كل ضيف يوصله رابط باسمه، وتشوفون مين فتح ومين أكّد.", "Pick one or more of your guest lists and send. Each guest gets a link with their name, and you can see who opened it and who replied.")}</p>
      <button className="primary" onClick={() => setMode("send")}>{t("اختاروا لمين ترسلون", "Choose who to send to")}</button>
    </div>}
    {state === "loading" && <div className="skeleton-rows" aria-hidden="true"><span /><span /><span /></div>}
  </section>;
}

type Available = { email: boolean; whatsapp: boolean };

function SendPanel({ event, language, guests, available, onChanged }: { event: Event; language: Language; guests: Guest[]; available: Available; onChanged: () => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [book, setBook] = useState<{ lists: GuestListRow[]; everyone: ListGuest[] } | null>(null);
  const [bookState, setBookState] = useState<"loading" | "ready" | "missing" | "failed">("loading");
  const [picked, setPicked] = useState<Set<string>>(() => new Set(guests.length ? ["invited"] : []));
  const waiting = useMemo(() => guests.filter(g => g.sent_at && !g.replied_at), [guests]);
  const coming = useMemo(() => guests.filter(g => g.attending), [guests]);
  const [channel, setChannel] = useState<Channel>(available.email ? "email" : "whatsapp");
  const [resend, setResend] = useState(false);
  const [wording, setWording] = useState<Language>(language);
  const [message, setMessage] = useState(defaultMessage(language, event.title));
  const [subject, setSubject] = useState(defaultSubject(language, event.title));
  const [plan, setPlan] = useState<Plan | null>(null);
  const [progress, setProgress] = useState<{ done: number; failed: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [step, setStep] = useState(0);
  const [queue, setQueue] = useState<Guest[] | null>(null);
  const [links, setLinks] = useState<Guest[] | null>(null);
  const [working, setWorking] = useState(false);
  const [guest, setGuest] = useState(false);
  useEffect(() => { supabase()?.auth.getUser().then(({ data }) => setGuest(!!data.user?.is_anonymous)).catch(() => {}); }, []);
  const box = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    readGuestBook().then(result => { setBook(result); setBookState("ready"); })
      .catch(e => setBookState(/42P01|PGRST205/.test(String(e?.code ?? "")) ? "missing" : "failed"));
  }, []);
  useEffect(() => { if (available.email && channel === "whatsapp" && !guests.length) setChannel("email"); }, [available.email]); // eslint-disable-line react-hooks/exhaustive-deps
  const sources = useMemo<Source[]>(() => {
    const chosen: Source[] = [];
    if (picked.has("invited") && guests.length) chosen.push({ id: "invited", name: t("ضيوف هذي الدعوة", "This invitation's guests"), people: guests });
    if (picked.has("waiting")) chosen.push({ id: "waiting", name: t("اللي ما ردّوا", "Not replied yet"), people: waiting });
    if (picked.has("coming")) chosen.push({ id: "coming", name: t("اللي بيحضرون", "Coming"), people: coming });
    for (const list of book?.lists ?? []) if (picked.has(list.id)) chosen.push({ id: list.id, name: list.name, people: (book?.everyone ?? []).filter(g => g.list_id === list.id) });
    return chosen;
  }, [picked, guests, book]); // eslint-disable-line react-hooks/exhaustive-deps
  const automatic = channel === "links" || available[channel];
  // Reminders and thank-you notes go to people who already got the invitation, so they are never skipped as already sent.
  const followUp = picked.has("waiting") || picked.has("coming");
  const preview = useMemo(() => planSend(sources, guests, channel, { automaticWhatsApp: available.whatsapp, resend: resend || followUp }), [sources, guests, channel, available.whatsapp, resend, followUp]);
  const origin = shareOrigin();
  const sample = preview.recipients[0]?.person ?? preview.people[0]?.person;
  const personal = (person: { prefix: string | null; first_name: string | null; last_name: string | null; full_name: string }, token: string) => {
    const text = fillMerge(message, guestValues({ prefix: person.prefix, first_name: person.first_name, last_name: person.last_name, name: person.full_name }));
    const url = origin + personalPath(token);
    return /\{link\}/.test(text) ? text.replace(/\{link\}/g, url) : text.trim() + "\n" + url;
  };
  function reset() { setStep(0); setQueue(null); setLinks(null); setProgress(null); setFinished(false); setError(""); }
  function toggle(id: string) { const next = new Set(picked); if (next.has(id)) next.delete(id); else next.add(id); setPicked(next); reset(); }
  function switchWording(next: Language) {
    // Swap only text the host hasn't changed, so their own words are never lost.
    if (message === defaultMessage(wording, event.title)) setMessage(defaultMessage(next, event.title));
    if (subject === defaultSubject(wording, event.title)) setSubject(defaultSubject(next, event.title));
    setWording(next);
  }
  function insert(token: string) {
    const area = box.current;
    const start = area?.selectionStart ?? message.length, end = area?.selectionEnd ?? message.length;
    setMessage(message.slice(0, start) + token + message.slice(end));
    requestAnimationFrame(() => { area?.focus(); area?.setSelectionRange(start + token.length, start + token.length); });
  }
  function review() {
    reset();
    setPlan(preview);
    dialog.current?.showModal();
  }
  // Puts everyone picked onto the invitation (each gets a personal link), refreshes changed details, and returns who to send to.
  async function prepare(current: Plan): Promise<Guest[]> {
    const client = supabase()!;
    const created = new Map<Entry, Guest>();
    const rows = current.toAdd.map(e => ({
      invitation_id: event.id, contact_id: e.contactId, prefix: e.person.prefix, full_name: e.person.full_name,
      first_name: e.person.first_name, last_name: e.person.last_name, email: e.person.email, phone: e.person.phone,
      allowed_plus_ones: e.person.allowed_plus_ones ?? null,
    }));
    for (let i = 0; i < rows.length; i += 500) {
      const { data, error } = await client.from("guests").insert(rows.slice(i, i + 500)).select(columns);
      if (error) throw error;
      (data as Guest[]).forEach((g, j) => created.set(current.toAdd[i + j], g));
    }
    const stale = current.people.filter(e => e.guest && (e.person.email !== e.guest.email || e.person.phone !== e.guest.phone || e.person.prefix !== e.guest.prefix || e.person.full_name !== e.guest.full_name));
    await Promise.all(stale.map(e => client.from("guests").update({
      email: e.person.email, phone: e.person.phone, prefix: e.person.prefix, full_name: e.person.full_name,
      first_name: e.person.first_name, last_name: e.person.last_name, ...(e.contactId ? { contact_id: e.contactId } : {}),
    }).eq("id", e.guest!.id)));
    return current.recipients.map(e => {
      const row = (e.guest as Guest | null) ?? created.get(e)!;
      return { ...row, email: e.person.email, phone: e.person.phone, prefix: e.person.prefix, full_name: e.person.full_name, first_name: e.person.first_name, last_name: e.person.last_name };
    });
  }
  async function confirm() {
    if (!plan || working) return;
    setWorking(true); setError("");
    let recipients: Guest[];
    try { recipients = await prepare(plan); }
    catch (e) {
      const text = e && typeof e === "object" && "message" in e ? String(e.message) : "";
      setError(isGuestLimit(e) ? guestLimitText(ar) : /guest_limit/.test(text) ? t("الحد ٢٠٠٠ ضيف لكل دعوة.", "Each invitation can have up to 2,000 guests.") : t("ما قدرنا نجهز القائمة. جرّبوا مرة ثانية.", "Could not prepare the list. Try again."));
      setWorking(false); return;
    }
    dialog.current?.close();
    setWorking(false);
    onChanged();
    if (channel === "links") { setLinks(recipients); return; }
    if (!automatic) { setQueue(recipients); setStep(0); return; }
    await sendAll(recipients);
  }
  async function sendAll(list: Guest[]) {
    setFinished(false);
    const ids = list.map(g => g.id);
    if (!ids.length) { setFinished(true); return; }
    const session = (await supabase()!.auth.getSession()).data.session;
    if (!session) { setError(t("سجّلوا دخول مرة ثانية.", "Please sign in again.")); return; }
    let done = 0, failed = 0;
    setProgress({ done, failed, total: ids.length });
    for (let i = 0; i < ids.length; i += 25) {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ invitation: event.id, channel, guests: ids.slice(i, i + 25), message, subject, language: wording }),
      });
      const body = await response.json().catch(() => ({})) as { results?: { ok: boolean }[]; error?: string; skipped?: number; guest?: boolean };
      if (!response.ok) {
        setError(body.error === "guest_limit_reached" ? guestLimitText(ar)
          : body.error === "send_quota" ? t("وصلتوا حد الإرسال اليومي. كمّلوا بكرة.", "You've reached today's sending limit. Continue tomorrow.")
          : body.error === "confirm_email" ? t("أكّدوا إيميلكم أول.", "Confirm your email address first.")
          : t("وقف الإرسال. جرّبوا مرة ثانية.", "Sending stopped. Please try again."));
        break;
      }
      for (const result of body.results ?? []) if (result.ok) done++; else failed++;
      setProgress({ done, failed, total: ids.length });
      if (body.skipped && body.guest) { setError(guestLimitText(ar)); break; }
      if (body.skipped) { setError(t("وصلتوا حد الإرسال اليومي. الباقي بكرة.", "You've reached today's sending limit. The rest can go tomorrow.")); break; }
    }
    setFinished(true);
    onChanged();
  }
  async function markSent(guest: Guest, via: "whatsapp" | "manual") {
    await supabase()!.from("guests").update({ sent_via: via, sent_at: new Date().toISOString(), send_error: null }).eq("id", guest.id);
  }
  function downloadLinks(list: Guest[]) {
    const cell = (value: string) => '"' + (/^[\s]*[=+\-@]/.test(value) ? "'" + value : value).replaceAll('"', '""') + '"';
    const csv = [["Name", "Email", "Phone", "Personal link"], ...list.map(g => [fullLabel(g), g.email ?? "", g.phone ?? "", origin + personalPath(g.token)])]
      .map(r => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "personal-links.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    void Promise.all(list.filter(g => !g.sent_at).map(g => markSent(g, "manual"))).then(onChanged);
  }
  const current = queue?.[step];
  useEffect(() => { if (queue && step >= queue.length) onChanged(); }, [queue, step]); // eslint-disable-line react-hooks/exhaustive-deps
  const channelCount = (c: Channel) => preview.people.filter(e => c === "email" ? e.person.email : c === "whatsapp" && available.whatsapp ? e.person.phone : true).length;
  const lists = book?.lists ?? [];
  const listCount = (id: string) => (book?.everyone ?? []).filter(g => g.list_id === id).length;
  const sendLabel = channel === "email" ? t("بالإيميل", "by email") : channel === "whatsapp" ? t("على واتساب", "on WhatsApp") : t("كرابط شخصي", "as a personal link");
  return <div className="send-panel">
    <fieldset className="send-sources"><legend>{t("لمين ترسلون؟", "Who is it for?")}</legend>
      {guests.length > 0 && <label className={picked.has("invited") ? "chosen" : ""}><input type="checkbox" checked={picked.has("invited")} onChange={() => toggle("invited")} />
        <b>{t("ضيوف هذي الدعوة", "This invitation's guests")}</b><small>{number(guests.length, ar)} {guestWord(guests.length, ar)}</small></label>}
      {waiting.length > 0 && <label className={picked.has("waiting") ? "chosen" : ""}><input type="checkbox" checked={picked.has("waiting")} onChange={() => toggle("waiting")} />
        <b>{t("تذكير اللي ما ردّوا", "Remind people who haven't replied")}</b><small>{number(waiting.length, ar)} {guestWord(waiting.length, ar)}</small></label>}
      {coming.length > 0 && <label className={picked.has("coming") ? "chosen" : ""}><input type="checkbox" checked={picked.has("coming")} onChange={() => toggle("coming")} />
        <b>{t("اللي أكدوا حضورهم", "People who are coming")}</b><small>{number(coming.length, ar)} {guestWord(coming.length, ar)}</small></label>}
      {lists.map(list => <label key={list.id} className={picked.has(list.id) ? "chosen" : ""}><input type="checkbox" checked={picked.has(list.id)} onChange={() => toggle(list.id)} />
        <b dir="auto">{list.name}</b><small>{number(listCount(list.id), ar)} {guestWord(listCount(list.id), ar)}</small></label>)}
      {bookState === "loading" && <p className="panel-hint">{t("نجيب قوائمكم…", "Loading your lists…")}</p>}
      {bookState === "missing" && <p className="guest-warning">{t("قوائم الضيوف تحتاج تحديث قاعدة البيانات.", "Guest lists need the latest database update.")}</p>}
      {bookState === "ready" && !lists.length && <p className="panel-hint">{t("ما عندكم قوائم للحين. ", "You have no guest lists yet. ")}<a href={"/guests?lang=" + language}>{t("سوّوا أول قائمة", "Create your first list")}</a></p>}
      {bookState === "ready" && lists.length > 0 && <a className="panel-hint" href={"/guests?lang=" + language}>{t("تعديل القوائم", "Edit your lists")}</a>}
    </fieldset>
    <fieldset className="send-channel is-three"><legend>{t("طريقة الإرسال", "Send by")}</legend>
      {(["email", "whatsapp", "links"] as const).map(c => <label key={c} className={channel === c ? "chosen" : ""}>
        <input type="radio" name={"channel-" + event.id} checked={channel === c} onChange={() => { setChannel(c); reset(); }} />
        <Icon name={c === "email" ? "mail" : c === "whatsapp" ? "chat" : "link"} size={18} />
        <b>{c === "email" ? t("إيميل", "Email") : c === "whatsapp" ? t("واتساب", "WhatsApp") : t("روابط شخصية", "Personal links")}</b>
        <small>{c === "links" ? t("انسخوها وأرسلوها بنفسكم", "Copy and share them yourself")
          : number(channelCount(c), ar) + " " + guestWord(channelCount(c), ar) + " · " + (available[c] ? t("تلقائي", "automatic") : c === "whatsapp" ? t("واحد واحد", "one by one") : t("غير مفعّل", "not set up"))}</small>
      </label>)}
    </fieldset>
    {channel !== "links" && <label className="toggle-ctl"><input type="checkbox" checked={resend} onChange={e => { setResend(e.target.checked); reset(); }} /><span>{t("أرسلوا مرة ثانية للي وصلتهم من قبل", "Send again to people who already got it")}</span></label>}
    {channel !== "links" && !(channel === "whatsapp" && available.whatsapp) && <>
      <div className="message-head">
        <span>{t("الرسالة", "Message")}</span>
        <div className="seg" role="group" aria-label={t("لغة الرسالة", "Message language")}>
          <button type="button" aria-pressed={wording === "ar"} onClick={() => switchWording("ar")} lang="ar">عربي</button>
          <button type="button" aria-pressed={wording === "en"} onClick={() => switchWording("en")} lang="en">English</button>
        </div>
      </div>
      <MessageWriter language={language} wording={wording} title={event.title} channel={channel}
        initialKind={picked.has("waiting") ? "reminder" : picked.has("coming") ? "thanks" : "invite"}
        onWritten={(text, title) => { setMessage(text); if (title) setSubject(title); }} />
      {channel === "email" && <label className="ctl"><span>{t("عنوان الإيميل", "Email subject")}</span><input value={subject} maxLength={140} dir={wording === "ar" ? "rtl" : "ltr"} onChange={e => setSubject(e.target.value)} /></label>}
      <label className="ctl"><span className="sr-only">{t("نص الرسالة", "Message text")}</span><textarea ref={box} rows={5} dir={wording === "ar" ? "rtl" : "ltr"} value={message} maxLength={1200} onChange={e => setMessage(e.target.value)} /></label>
      <div className="chip-row" role="group" aria-label={t("حقول تتعبى لكل ضيف", "Fields filled in for each guest")}>
        {(Object.keys(mergeLabels) as (keyof typeof mergeLabels)[]).map(field => <button key={field} type="button" onClick={() => insert("{" + field + "}")}>+ {mergeLabels[field][ar ? 0 : 1]}</button>)}
        <button type="button" onClick={() => insert("{link}")}>+ {t("رابط الدعوة", "Invitation link")}</button>
      </div>
      <p className="panel-hint">{t("أي حقل ما له قيمة عند الضيف ما يظهر، مثل اللقب أو اسم العائلة.", "A field a guest has no value for is left out, such as a title or last name.")}</p>
      {sample && <figure className="message-preview"><figcaption>{t("هكذا توصل لـ ", "How it reaches ")}<bdi>{sample.full_name}</bdi></figcaption><p dir={wording === "ar" ? "rtl" : "ltr"}>{personal(sample, "…")}</p></figure>}
    </>}
    {channel === "whatsapp" && available.whatsapp && <p className="panel-hint">{t("واتساب التلقائي يستخدم القالب المعتمد من واتساب للأعمال، مع اسم الضيف ورابطه الخاص.", "Automatic WhatsApp uses your approved WhatsApp Business template, with each guest's name and personal link.")}</p>}
    {isLocalLink(origin) && <p className="guest-warning">{t("الروابط الحين تفتح على جهازكم بس. أرسلوا من الموقع المنشور أو حطوا NEXT_PUBLIC_SITE_URL.", "These links only open on this computer. Send from the live site, or set NEXT_PUBLIC_SITE_URL.")}</p>}
    {channel === "email" && !available.email ? <p className="guest-warning">{t("الإرسال بالإيميل يحتاج إعداد Resend أو SMTP في إعدادات الموقع. تقدرون ترسلون بواتساب أو بالروابط الشخصية.", "Email sending needs Resend or SMTP in the site settings. You can send on WhatsApp or with personal links instead.")}</p>
      : !queue && !links && !progress && <button className="primary send-go" disabled={!preview.people.length || bookState === "loading"} onClick={review}>
        <Icon name="send" size={16} />{preview.people.length ? t("راجعوا وأرسلوا", "Review and send") + " · " + number(preview.recipients.length, ar) + " " + guestWord(preview.recipients.length, ar) : t("اختاروا قائمة أول", "Choose a list first")}
      </button>}
    {progress && <>
      <div className="send-progress" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done + progress.failed}>
        <span style={{ width: ((progress.done + progress.failed) / Math.max(1, progress.total) * 100) + "%" }} />
      </div>
      <p className="send-count" aria-live="polite"><b key={progress.done} className="pop-in">{number(progress.done, ar)}</b> {t("وصلت", "sent")}{progress.failed ? " · " + number(progress.failed, ar) + t(" ما وصلت", " failed") : ""}</p>
      {finished && !error && progress.failed === 0 && <SuccessCheck label={t("انرسلت كل الدعوات", "All invitations sent")} />}
      {finished && <button onClick={reset}>{t("إرسال ثاني", "Send another batch")}</button>}
    </>}
    {queue && (current ? <div className="wa-queue">
      <p><b key={step} className="pop-in">{number(step + 1, ar)}</b> / {number(queue.length, ar)} · <bdi>{fullLabel(current)}</bdi> {current.phone ? <span dir="ltr">{current.phone}</span> : <small>{t("بدون رقم، اختاروا المحادثة في واتساب", "no number, pick the chat in WhatsApp")}</small>}</p>
      <div className="account-actions">
        <a className="primary" href={whatsAppLink(personal(current, current.token), current.phone ?? undefined)} target="_blank" rel="noopener noreferrer" onClick={() => { void markSent(current, "whatsapp"); setTimeout(() => setStep(s => s + 1), 400); }}>
          <Icon name="chat" size={16} />{t("افتحوا واتساب", "Open WhatsApp")}</a>
        <button onClick={() => setStep(step + 1)}>{t("تخطي", "Skip")}</button>
      </div>
      <small>{t("يفتح واتساب والرسالة جاهزة. اضغطوا إرسال هناك وارجعوا هنا للي بعده.", "WhatsApp opens with the message ready. Tap send there, then come back for the next guest.")}</small>
    </div> : <SuccessCheck label={t("خلصت القائمة", "That's everyone")} />)}
    {links && <div className="link-list">
      <div className="account-actions">
        <button className="primary" onClick={() => downloadLinks(links)}><Icon name="download" size={16} />{t("تحميل الروابط CSV", "Download links as CSV")}</button>
        <button onClick={reset}>{t("تم", "Done")}</button>
      </div>
      <ul className="guest-rows">{links.map(g => <li key={g.id}>
        <div className="guest-who"><bdi>{fullLabel(g)}</bdi><small dir="ltr">{origin + personalPath(g.token)}</small></div><span />
        <div className="guest-actions"><button aria-label={t("نسخ رابط ", "Copy link for ") + g.full_name} onClick={async () => { await navigator.clipboard.writeText(personal(g, g.token)); void markSent(g, "manual"); }}><Icon name="copy" size={15} /></button></div>
      </li>)}</ul>
      <p className="panel-hint">{t("زر النسخ ينسخ الرسالة مع الرابط الشخصي.", "Copy puts the message and the personal link on your clipboard.")}</p>
    </div>}
    {error && <p className="field-error shake" role="alert">{withSignUp(error)}</p>}
    <dialog ref={dialog} className="share-dialog send-summary" aria-labelledby={"summary-" + event.id} onClick={e => { if (e.target === dialog.current && !working) dialog.current.close(); }}>
      {plan && <Summary plan={plan} channel={channel} automatic={automatic} sources={sources} ar={ar} id={"summary-" + event.id} label={sendLabel} guest={guest} />}
      {error && <p className="field-error" role="alert">{withSignUp(error)}</p>}
      <div className="account-actions">
        <button type="button" disabled={working} onClick={() => dialog.current?.close()}>{t("رجوع", "Go back")}</button>
        <button type="button" className="primary" disabled={working || !plan?.people.length} onClick={() => void confirm()}>
          {working ? t("نجهز…", "Preparing…") : !plan?.recipients.length ? t("أضيفوهم للدعوة بس", "Just add them to the invitation")
            : channel === "links" ? t("جهزوا ", "Make ") + number(plan.recipients.length, ar) + t(" رابط", plan.recipients.length === 1 ? " link" : " links")
            : t("تأكيد وإرسال لـ ", "Confirm and send to ") + number(plan.recipients.length, ar) + " " + guestWord(plan.recipients.length, ar)}
        </button>
      </div>
    </dialog>
  </div>;
}

// What will happen, in plain words, before anything is sent.
function Summary({ plan, channel, automatic, sources, ar, id, label, guest }: { plan: Plan; channel: Channel; automatic: boolean; sources: Source[]; ar: boolean; id: string; label: string; guest: boolean }) {
  const t = (a: string, e: string) => ar ? a : e;
  const names = (entries: Entry[]) => andList(entries.map(e => fullLabel(e.person)), ar);
  const from = andList(sources.map(s => s.name), ar, 3);
  const items: [string, string][] = [];
  if (plan.repeats.length) items.push(["is-info", t(number(plan.repeats.length, ar) + " " + guestWord(plan.repeats.length, ar) + " موجودين أكثر من مرة، ينرسل لهم مرة وحدة: " + names(plan.repeats),
    plan.repeats.length + " " + guestWord(plan.repeats.length, false) + " appear more than once and get it once: " + names(plan.repeats))]);
  for (const s of plan.sharedContact.slice(0, 3)) items.push(["is-info", t("يشاركون نفس الإيميل أو الرقم، وكل واحد يوصله رابطه: ", "Share one email or number, and each gets their own link: ") + andList(s.names, ar)]);
  for (const s of plan.sameName.slice(0, 3)) items.push(["is-info", t("فيه " + number(s.count, ar) + " بنفس الاسم «" + s.name + "» وبيانات مختلفة، تأكدوا إنهم أشخاص مختلفين.", s.count + " different people are called \"" + s.name + "\". Check they are really different people.")]);
  if (plan.unreachable.length) items.push(["is-warn", channel === "email"
    ? t(number(plan.unreachable.length, ar) + " بدون إيميل وما راح توصلهم: " + names(plan.unreachable) + ". بينضافون للدعوة وتقدرون تنسخون روابطهم.", plan.unreachable.length + " have no email and won't receive it: " + names(plan.unreachable) + ". They are added to the invitation so you can copy their links.")
    : t(number(plan.unreachable.length, ar) + " بدون رقم جوال وما راح توصلهم: " + names(plan.unreachable) + ".", plan.unreachable.length + " have no phone number and won't receive it: " + names(plan.unreachable) + ".")]);
  if (plan.chooseChat.length) items.push(["is-info", t(number(plan.chooseChat.length, ar) + " بدون رقم، واتساب يفتح وتختارون محادثتهم: " + names(plan.chooseChat), plan.chooseChat.length + " have no number. WhatsApp opens and you pick their chat: " + names(plan.chooseChat))]);
  const skipped = plan.alreadySent.filter(e => !plan.recipients.includes(e));
  if (skipped.length) items.push(["is-info", t(number(skipped.length, ar) + " وصلتهم من قبل وما راح نرسل لهم مرة ثانية.", skipped.length + " already got it and won't be sent it again.")]);
  if (plan.toAdd.length) items.push(["is-info", t(number(plan.toAdd.length, ar) + " " + guestWord(plan.toAdd.length, ar) + " جدد بينضافون لهذي الدعوة برابط خاص لكل واحد.", plan.toAdd.length + " new " + guestWord(plan.toAdd.length, false) + " will be added to this invitation, each with a personal link.")]);
  if (guest && channel !== "links" && automatic && plan.recipients.length > 5) items.push(["is-warn", t("كضيف تقدرون ترسلون ٥ باليوم بس. أول ٥ يوصلهم، وللباقي سوّوا حساب مجاني أو انسخوا روابطهم.", "As a guest you can send 5 a day. The first 5 get it. For the rest, create a free account or copy their links.")]);
  if (guest && plan.toAdd.length + plan.people.filter(e => e.guest).length > 5) items.push(["is-warn", t("كضيف تقدرون تضيفون ٥ ضيوف لكل دعوة. سوّوا حساب مجاني عشان تضيفون الكل.", "As a guest you can have 5 guests on an invitation. Create a free account to add everyone.")]);
  if (channel === "email" && automatic && plan.recipients.length > 300) items.push(["is-warn", t("الحد ٣٠٠ إيميل باليوم. الباقي ترسلونه بكرة.", "The limit is 300 emails a day. The rest can go tomorrow.")]);
  return <>
    <h2 id={id}>{t("قبل الإرسال", "Before you send")}</h2>
    <p className="summary-lead"><b>{number(plan.recipients.length, ar)}</b> {guestWord(plan.recipients.length, ar)} {t("توصلهم الدعوة " + label + " من ", "will get it " + label + ", from ")}<bdi>{from}</bdi>
      {plan.picked !== plan.people.length && <small>{t(" (" + number(plan.picked, ar) + " اسم في القوائم، " + number(plan.people.length, ar) + " شخص بعد دمج المكرر)", " (" + plan.picked + " entries on the lists, " + plan.people.length + " people once repeats are merged)")}</small>}</p>
    {items.length > 0 ? <ul className="summary-list">{items.map(([tone, text], i) => <li key={i} className={tone}>{text}</li>)}</ul>
      : <p className="panel-hint">{t("كل شي جاهز. ما فيه مكرر ولا أحد ناقصه شي.", "Everything is ready. No repeats and nobody is missing anything.")}</p>}
  </>;
}

type Written = { model: string; latencyMs: number; promptTokens: number | null; completionTokens: number | null };

// Nebius Token Factory writes the message: an invitation, a reminder, a thank-you note or a change notice.
// It only sees the event title and the host's notes, never the guests.
function MessageWriter({ language, wording, title, channel, initialKind, onWritten }: {
  language: Language; wording: Language; title: string; channel: Channel; initialKind: "invite" | "reminder" | "thanks";
  onWritten: (message: string, subject: string) => void;
}) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [available, setAvailable] = useState(false);
  const [kind, setKind] = useState<string>(initialKind);
  const [tone, setTone] = useState("warm");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proof, setProof] = useState<Written | null>(null);
  useEffect(() => { fetch("/api/assist").then(r => r.json()).then(b => setAvailable(!!b.available)).catch(() => {}); }, []);
  useEffect(() => { setKind(initialKind); }, [initialKind]);
  if (!available) return null;
  async function write() {
    setBusy(true); setError("");
    try {
      const session = (await supabase()!.auth.getSession()).data.session;
      if (!session) throw Error("sign_in_required");
      const response = await fetch("/api/assist", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ kind, tone, language: wording, title, notes, channel }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(body.error === "writer_failed" && body.reason ? "writer_failed:" + body.reason : body.error || "writer_failed");
      onWritten(body.message, body.subject);
      setProof({ model: body.model, latencyMs: body.latencyMs, promptTokens: body.promptTokens, completionTokens: body.completionTokens });
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      setError(code === "guest_limit_reached" ? guestLimitText(ar) : code === "assist_quota" ? t("خلصت كتابات اليوم. ترجع بكرة.", "You've used today's writing help. It's back tomorrow.")
        : code === "assist_setup" ? t("الكاتب يحتاج تحديث قاعدة البيانات.", "The writer needs the latest database update.")
        : t("ما ضبطت الكتابة هالمرة. جرّبوا مرة ثانية أو اكتبوا بنفسكم.", "The writer didn't come through this time. Try again or write your own.") + (code && code !== "writer_failed" ? " (" + code.replace("writer_failed:", "") + ")" : ""));
    } finally { setBusy(false); }
  }
  return <div className="message-writer">
    <div className="writer-row">
      <label className="ctl"><span>{t("وش تبون تكتبون؟", "What to write")}</span>
        <select value={kind} onChange={e => setKind(e.target.value)}>
          <option value="invite">{t("دعوة", "Invitation")}</option>
          <option value="reminder">{t("تذكير بالرد", "Reply reminder")}</option>
          <option value="thanks">{t("شكر بعد المناسبة", "Thank you after the event")}</option>
          <option value="update">{t("تنبيه بتغيير", "Change notice")}</option>
        </select></label>
      <label className="ctl"><span>{t("الأسلوب", "Tone")}</span>
        <select value={tone} onChange={e => setTone(e.target.value)}>
          <option value="warm">{t("دافي", "Warm")}</option>
          <option value="formal">{t("رسمي", "Formal")}</option>
          <option value="short">{t("مختصر", "Short")}</option>
          <option value="playful">{t("خفيف", "Playful")}</option>
        </select></label>
    </div>
    <label className="ctl"><span>{t("شي تبون نذكره؟ اختياري", "Anything to mention? Optional")}</span>
      <input value={notes} maxLength={500} dir="auto" placeholder={t("مثل: اللبس رسمي، والمواقف خلف القاعة", "Like: formal dress, parking behind the hall")} onChange={e => setNotes(e.target.value)} /></label>
    <div className="writer-go">
      <button type="button" disabled={busy} onClick={() => void write()}><Icon name="pen" size={15} />{busy ? t("نكتب…", "Writing…") : t("اكتبوها لي", "Write it for me")}</button>
      {proof && <p className="writer-proof" dir="ltr"><b>Nebius Token Factory</b> · <bdi>{proof.model}</bdi> · {proof.latencyMs.toLocaleString("en-GB")} ms{proof.completionTokens != null ? " · " + ((proof.promptTokens ?? 0) + proof.completionTokens) + " tokens" : ""}</p>}
    </div>
    {error && <p className="field-error" role="alert">{error}</p>}
    <p className="panel-hint">{t("الكاتب يشوف عنوان المناسبة وملاحظاتكم بس، ما يشوف أسماء ضيوفكم أو أرقامهم. راجعوا الرسالة قبل الإرسال.", "The writer only sees the event title and your notes, never your guests' names or numbers. Check the message before you send.")}</p>
  </div>;
}

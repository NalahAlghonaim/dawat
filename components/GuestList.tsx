"use client";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { supabase } from "../lib/supabase/browser";
import { buildGuests, canImport, countries, guessRoles, hasHeader, parseTable, roleLabels, roles, type Role } from "../lib/guest-import";
import { fillMerge, guestValues, mergeLabels } from "../lib/merge";
import { isLocalLink, personalPath, shareOrigin, whatsAppLink } from "../lib/site";
import type { Language } from "../lib/invitation";
import { Icon } from "./Icon";

export type Guest = {
  id: string; token: string; full_name: string; first_name: string | null; last_name: string | null;
  email: string | null; phone: string | null; sent_via: string | null; sent_at: string | null; send_error: string | null;
  opened_at: string | null; attending: boolean | null; plus_ones: number; replied_at: string | null;
};
type Event = { id: string; title: string; language: Language; published: boolean };
type Channel = "email" | "whatsapp";
const columns = "id,token,full_name,first_name,last_name,email,phone,sent_via,sent_at,send_error,opened_at,attending,plus_ones,replied_at";

export function defaultMessage(language: Language, title: string, personal = true) {
  return language === "ar"
    ? (personal ? "أهلًا {first_name}\n" : "") + "يسعدنا تشريفكم في " + title + "\nالدعوة وتأكيد الحضور من هنا\n{link}"
    : (personal ? "Hi {first_name},\n" : "") + "We would love you to join us for " + title + ".\nYour invitation and RSVP\n{link}";
}

// Arabic counts: ضيف for one and eleven up, ضيوف for two to ten.
export const guestWord = (n: number, ar: boolean) => ar ? (n >= 2 && n <= 10 ? "ضيوف" : "ضيف") : n === 1 ? "guest" : "guests";
const number = (n: number, ar: boolean) => n.toLocaleString(ar ? "ar-SA" : "en-GB");

export function Count({ value, label, ar = false }: { value: number; label: string; ar?: boolean }) {
  return <div className="stat"><b key={value} className="pop-in">{number(value, ar)}</b><span>{label}</span></div>;
}

export function SuccessCheck({ label }: { label: string }) {
  return <p className="success-check" role="status"><svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><circle cx="12" cy="12" r="10" /><path d="M7 12.5l3.2 3.2L17 9" /></svg>{label}</p>;
}

export function GuestList({ event, language, onPublish }: { event: Event; language: Language; onPublish: () => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [guests, setGuests] = useState<Guest[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed" | "missing">("loading");
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<"" | "import" | "add" | "send">("");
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
      const result = await client.from("guests").select(columns).eq("invitation_id", event.id).order("created_at").order("id").limit(2000);
      if (!alive) return;
      if (result.error) { setState(/42P01|PGRST205/.test(result.error.code ?? "") ? "missing" : "failed"); return; }
      setGuests(result.data as Guest[]); setState("ready");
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
    coming: guests.filter(g => g.attending).reduce((n, g) => n + 1 + g.plus_ones, 0),
  }), [guests]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? guests.filter(g => [g.full_name, g.email, g.phone].some(v => v?.toLowerCase().includes(q))) : guests;
  }, [guests, query]);
  const pageSize = 30;
  if (state === "missing") return <p className="guest-warning" role="alert">{t("قائمة الضيوف تحتاج تحديث قاعدة البيانات. شغّلوا ملف الترحيل الجديد في Supabase.", "The guest list needs the new database update. Run the latest migration in Supabase.")}</p>;
  if (state === "failed") return <p role="alert">{t("ما قدرنا نجيب الضيوف. جرّبوا مرة ثانية.", "Guests could not load. Please try again.")} <button onClick={reload}>{t("إعادة المحاولة", "Try again")}</button></p>;
  function status(guest: Guest) {
    if (guest.replied_at) return guest.attending
      ? [t("بيحضر", "Coming") + (guest.plus_ones ? " +" + guest.plus_ones : ""), "is-yes"]
      : [t("اعتذر", "Declined"), "is-no"];
    if (guest.send_error) return [t("ما وصل", "Not delivered"), "is-error"];
    if (guest.opened_at) return [t("فتح الدعوة", "Opened"), "is-open"];
    if (guest.sent_at) return [guest.sent_via === "email" ? t("انرسل بالإيميل", "Emailed") : t("انرسل واتساب", "Sent on WhatsApp"), "is-sent"];
    return [t("ما انرسل", "Not sent"), ""];
  }
  async function remove(guest: Guest) {
    if (!window.confirm(t("نحذف " + guest.full_name + " من القائمة؟", "Remove " + guest.full_name + " from the list?"))) return;
    const { error } = await supabase()!.from("guests").delete().eq("id", guest.id);
    if (error) setNote(t("ما انحذف. جرّبوا مرة ثانية.", "Could not remove. Try again.")); else reload();
  }
  async function clearAll() {
    if (!window.confirm(t("نحذف كل الضيوف (" + guests.length + ") وروابطهم الخاصة وردودهم؟ ما نقدر نرجعهم.", "Delete all " + guests.length + " guests with their personal links and replies? This can't be undone."))) return;
    const { error } = await supabase()!.from("guests").delete().eq("invitation_id", event.id);
    if (error) setNote(t("ما انحذفت القائمة. جرّبوا مرة ثانية.", "Could not delete the list. Try again.")); else { setNote(t("انحذفت القائمة.", "List deleted.")); reload(); }
  }
  return <section className="guest-list" aria-label={t("قائمة الضيوف", "Guest list")}>
    <div className="guest-stats">
      <Count ar={language === "ar"} value={totals.listed} label={t("مدعو", "Invited")} />
      <Count ar={language === "ar"} value={totals.sent} label={t("انرسلت لهم", "Sent")} />
      <Count ar={language === "ar"} value={totals.opened} label={t("فتحوها", "Opened")} />
      <Count ar={language === "ar"} value={totals.coming} label={t("حاضرين مع المرافقين", "Coming, with plus-ones")} />
    </div>
    <div className="guest-tools" role="group" aria-label={t("أدوات القائمة", "List tools")}>
      <button aria-expanded={mode === "import"} onClick={() => setMode(mode === "import" ? "" : "import")}><Icon name="upload" size={16} />{t("استيراد CSV", "Import CSV")}</button>
      <button aria-expanded={mode === "add"} onClick={() => setMode(mode === "add" ? "" : "add")}><Icon name="plus" size={16} />{t("إضافة ضيف", "Add a guest")}</button>
      <button className="primary" aria-expanded={mode === "send"} disabled={!guests.length} onClick={() => setMode(mode === "send" ? "" : "send")}><Icon name="send" size={16} />{t("أرسلوا الدعوات", "Send invitations")}</button>
    </div>
    {note && <p className="host-notice" role="status">{note}</p>}
    {mode === "import" && <CsvImport event={event} language={language} existing={guests} onDone={count => { setMode(""); setNote(t("انضاف " + number(count, true) + " " + guestWord(count, true) + ".", number(count, false) + " " + guestWord(count, false) + " added.")); reload(); }} />}
    {mode === "add" && <AddGuest event={event} language={language} onDone={() => { setMode(""); reload(); }} />}
    {mode === "send" && (event.published
      ? <SendPanel event={event} language={language} guests={guests} available={available} onSent={reload} />
      : <div className="guest-warning"><p>{t("قبل الإرسال، فعّلوا رابط الضيوف للدعوة.", "Before sending, turn on the guest link for this invitation.")}</p><button className="primary" onClick={onPublish}>{t("إنشاء رابط الضيوف", "Create guest link")}</button></div>)}
    {guests.length > 0 ? <>
      {guests.length > 8 && <label className="host-search"><span className="sr-only">{t("بحث في الضيوف", "Search guests")}</span><input type="search" value={query} placeholder={t("ابحثوا باسم أو رقم…", "Find a name, email or number…")} onChange={e => { setQuery(e.target.value); setPage(0); }} /></label>}
      <ul className="guest-rows">
        {shown.slice(page * pageSize, (page + 1) * pageSize).map(guest => {
          const [label, tone] = status(guest);
          return <li key={guest.id}>
            <div className="guest-who"><bdi>{guest.full_name}</bdi><small dir="ltr">{[guest.email, guest.phone].filter(Boolean).join(" · ")}</small></div>
            <span className={"guest-status " + tone} title={guest.send_error ?? undefined}>{label}</span>
            <div className="guest-actions">
              <button onClick={async () => { await navigator.clipboard.writeText(link(guest)); setNote(t("نُسخ رابط " + guest.full_name + ".", "Copied " + guest.full_name + "'s link.")); }} aria-label={t("نسخ الرابط الشخصي لـ ", "Copy personal link for ") + guest.full_name}><Icon name="link" size={15} /></button>
              {guest.phone && <a href={whatsAppLink(fillMerge(defaultMessage(event.language, event.title), guestValues({ first_name: guest.first_name, last_name: guest.last_name, name: guest.full_name }, { first_name: "", last_name: "", name: "" })).replace(/\{link\}/g, link(guest)), guest.phone)} target="_blank" rel="noopener noreferrer" aria-label={t("واتساب لـ ", "WhatsApp ") + guest.full_name}><Icon name="chat" size={15} /></a>}
              <button onClick={() => void remove(guest)} aria-label={t("حذف ", "Remove ") + guest.full_name}><Icon name="trash" size={15} /></button>
            </div>
          </li>;
        })}
      </ul>
      {shown.length > pageSize && <div className="account-actions">
        <button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("السابق", "Previous")}</button>
        <span>{page + 1} / {Math.ceil(shown.length / pageSize)}</span>
        <button disabled={(page + 1) * pageSize >= shown.length} onClick={() => setPage(page + 1)}>{t("التالي", "Next")}</button>
      </div>}
      <details className="guest-danger"><summary>{t("خيارات القائمة", "List options")}</summary>
        <p>{t("بعد المناسبة تقدرون تحذفون القائمة كاملة مع الروابط الخاصة.", "After the event you can delete the whole list and its personal links.")}</p>
        <button className="danger-action" onClick={() => void clearAll()}>{t("حذف القائمة كاملة", "Delete the whole list")}</button>
      </details>
    </> : state === "ready" && mode !== "import" && <div className="guest-empty">
      <p>{t("ارفعوا قائمة ضيوفكم من Excel أو Google Sheets كملف CSV. كل ضيف يوصله رابط باسمه، وتشوفون مين فتح ومين أكّد.", "Upload your guest list from Excel or Google Sheets as a CSV. Each guest gets a link with their name, and you can see who opened it and who replied.")}</p>
      <button className="primary" onClick={() => setMode("import")}>{t("استيراد قائمة الضيوف", "Import your guest list")}</button>
    </div>}
    {state === "loading" && <div className="skeleton-rows" aria-hidden="true"><span /><span /><span /></div>}
  </section>;
}

function CsvImport({ event, language, existing, onDone }: { event: Event; language: Language; existing: Guest[]; onDone: (count: number) => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [rows, setRows] = useState<string[][]>([]);
  const [header, setHeader] = useState(true);
  const [map, setMap] = useState<Role[]>([]);
  const [country, setCountry] = useState(ar ? "966" : "44");
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  function load(text: string) {
    const table = parseTable(text);
    if (!table.length) { setError(t("الملف فاضي.", "That file is empty.")); return; }
    const withHeader = hasHeader(table);
    setRows(table); setHeader(withHeader); setMap(guessRoles(table, withHeader)); setError("");
  }
  async function file(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    if (/\.xlsx?$/i.test(chosen.name)) { setError(t("احفظوا الملف من Excel بصيغة CSV وارفعوه.", "Save the sheet from Excel as CSV, then upload that file.")); setShake(n => n + 1); return; }
    if (chosen.size > 2_000_000) { setError(t("الملف أكبر من ٢ ميجا.", "That file is over 2 MB.")); setShake(n => n + 1); return; }
    load(await chosen.text());
  }
  const width = rows.length ? Math.max(...rows.map(r => r.length)) : 0;
  const ok = canImport(map);
  const result = useMemo(() => rows.length ? buildGuests(rows, header, map, country, existing) : null, [rows, header, map, country, existing]);
  async function save() {
    if (!ok.name || !ok.contact || !result?.guests.length) {
      setError(!ok.name ? t("حددوا عمود الاسم.", "Choose which column has the names.")
        : !ok.contact ? t("نحتاج عمود إيميل أو رقم جوال عشان نرسل لكل ضيف.", "We need an email or phone column to send each invitation.")
        : t("ما فيه ضيوف جاهزين للاستيراد.", "No guests are ready to import."));
      setShake(n => n + 1);
      return;
    }
    setBusy(true); setError("");
    try {
      const client = supabase()!;
      for (let i = 0; i < result.guests.length; i += 500) {
        const { error } = await client.from("guests").insert(result.guests.slice(i, i + 500).map(g => ({ ...g, invitation_id: event.id })));
        if (error) throw error;
      }
      onDone(result.guests.length);
    } catch (error) {
      const text = error && typeof error === "object" && "message" in error ? String(error.message) : "";
      setError(/guest_limit/.test(text) ? t("الحد ٢٠٠٠ ضيف لكل دعوة.", "Each invitation can have up to 2,000 guests.") : t("ما انحفظت القائمة. جرّبوا مرة ثانية.", "The list could not be saved. Try again."));
      setShake(n => n + 1);
    } finally { setBusy(false); }
  }
  const reasons = result ? {
    name: result.skipped.filter(s => s.reason === "name").length,
    contact: result.skipped.filter(s => s.reason === "contact").length,
    duplicate: result.skipped.filter(s => s.reason === "duplicate").length,
  } : null;
  return <div className="csv-import">
    {!rows.length ? <>
      <h3>{t("ارفعوا قائمة الضيوف", "Upload your guest list")}</h3>
      <p>{t("من Excel أو Google Sheets اختاروا تحميل بصيغة CSV. نحتاج اسم وإيميل أو رقم جوال لكل ضيف.", "In Excel or Google Sheets, download the sheet as CSV. Each guest needs a name and an email or phone number.")}</p>
      <label className="file-drop"><input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={file} /><Icon name="upload" size={20} /><span>{t("اختاروا ملف CSV", "Choose a CSV file")}</span></label>
      <label className="ctl"><span>{t("أو الصقوا الخلايا من الجدول", "Or paste cells from your sheet")}</span>
        <textarea rows={4} dir="auto" value={pasted} onChange={e => setPasted(e.target.value)} placeholder={ar ? "سارة العتيبي	0501234567" : "Sara Ahmed	+44 7700 900123"} /></label>
      {pasted.trim() && <button onClick={() => load(pasted)}>{t("قراءة الخلايا", "Read these cells")}</button>}
    </> : <>
      <h3>{t("وش في كل عمود؟", "What is in each column?")}</h3>
      <p>{t("خمّنا لكم، عدّلوا اللي يحتاج. الاسم ممكن يكون كامل أو أول وعائلة.", "We made a guess. Change anything that's off. Names can be one full name column, or first and last name.")}</p>
      <label className="toggle-ctl"><input type="checkbox" checked={header} onChange={e => { setHeader(e.target.checked); setMap(guessRoles(rows, e.target.checked)); }} /><span>{t("أول سطر عناوين", "The first row is headings")}</span></label>
      <div className="column-map">
        {Array.from({ length: width }, (_, col) => <div key={col} className={"column-card" + (map[col] !== "ignore" ? " is-used" : "")}>
          <label><span className="column-title" dir="auto">{header ? rows[0][col] || t("عمود ", "Column ") + (col + 1) : t("عمود ", "Column ") + (col + 1)}</span>
            <select value={map[col] ?? "ignore"} onChange={e => setMap(map.map((role, i) => i === col ? e.target.value as Role : role === e.target.value && role !== "ignore" ? "ignore" : role))}>
              {roles.map(role => <option key={role} value={role}>{roleLabels[role][ar ? 0 : 1]}</option>)}
            </select></label>
          <ul>{rows.slice(header ? 1 : 0, header ? 4 : 3).map((row, i) => <li key={i} dir="auto">{row[col] || "—"}</li>)}</ul>
        </div>)}
      </div>
      {map.includes("phone") && <label className="ctl"><span>{t("مفتاح الدولة للأرقام اللي بدون مفتاح", "Country code for numbers without one")}</span>
        <select value={country} onChange={e => setCountry(e.target.value)}>{countries.map(([code, a, e]) => <option key={code} value={code}>{(ar ? a : e) + " +" + code}</option>)}</select></label>}
      {result && <p className="import-summary" role="status">
        <b>{number(result.guests.length, ar)}</b> {guestWord(result.guests.length, ar) + t(" جاهزين", " ready")}
        {reasons!.contact > 0 && <span>{" · " + number(reasons!.contact, ar) + t(" بدون إيميل أو رقم", " with no email or number")}</span>}
        {reasons!.name > 0 && <span>{" · " + number(reasons!.name, ar) + t(" بدون اسم", " with no name")}</span>}
        {reasons!.duplicate > 0 && <span>{" · " + number(reasons!.duplicate, ar) + t(" مكرر", " repeated")}</span>}
      </p>}
      <div className="account-actions">
        <button onClick={() => { setRows([]); setMap([]); setPasted(""); }}>{t("ملف ثاني", "Use another file")}</button>
        <button key={shake} className={"primary" + (shake ? " shake" : "")} disabled={busy} onClick={() => void save()}>{busy ? t("نضيفهم…", "Adding…") : t("أضيفوا الضيوف", "Add these guests")}</button>
      </div>
    </>}
    {error && <p key={"e" + shake} className="field-error shake" role="alert">{error}</p>}
  </div>;
}

function AddGuest({ event, language, onDone }: { event: Event; language: Language; onDone: () => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [country, setCountry] = useState(ar ? "966" : "44");
  const form = useRef<HTMLFormElement>(null);
  return <form ref={form} className="add-guest" onSubmit={async e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const row = [String(data.get("name") ?? ""), String(data.get("email") ?? ""), String(data.get("phone") ?? "")];
    const { guests } = buildGuests([row], false, ["full_name", "email", "phone"], country);
    if (!guests.length) { setError(t("اكتبوا الاسم وإيميل أو رقم صحيح.", "Add a name and a valid email or phone number.")); return; }
    setBusy(true);
    const { error } = await supabase()!.from("guests").insert({ ...guests[0], invitation_id: event.id });
    setBusy(false);
    if (error) setError(t("ما انضاف. جرّبوا مرة ثانية.", "Could not add this guest. Try again.")); else onDone();
  }}>
    <label className="ctl"><span>{t("الاسم", "Name")}</span><input name="name" required maxLength={160} dir="auto" autoComplete="off" /></label>
    <label className="ctl"><span>{t("الإيميل", "Email")}</span><input name="email" type="email" dir="ltr" autoComplete="off" /></label>
    <label className="ctl"><span>{t("رقم الجوال", "Phone number")}</span><input name="phone" type="tel" dir="ltr" autoComplete="off" /></label>
    <label className="ctl"><span>{t("الدولة", "Country")}</span><select value={country} onChange={e => setCountry(e.target.value)}>{countries.map(([code, a, e]) => <option key={code} value={code}>{(ar ? a : e) + " +" + code}</option>)}</select></label>
    <button className="primary" disabled={busy}>{t("إضافة", "Add")}</button>
    {error && <p className="field-error shake" role="alert">{error}</p>}
  </form>;
}

function SendPanel({ event, language, guests, available, onSent }: { event: Event; language: Language; guests: Guest[]; available: { email: boolean; whatsapp: boolean }; onSent: () => void }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [channel, setChannel] = useState<Channel>(guests.some(g => g.phone) ? "whatsapp" : "email");
  const [who, setWho] = useState<"new" | "all">("new");
  const [message, setMessage] = useState(defaultMessage(event.language, event.title));
  const [subject, setSubject] = useState(event.language === "ar" ? "دعوة " + event.title : "You're invited: " + event.title);
  const [progress, setProgress] = useState<{ done: number; failed: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [step, setStep] = useState(0);
  const [queue, setQueue] = useState<Guest[] | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const reachable = guests.filter(g => channel === "email" ? g.email : g.phone);
  const audience = who === "new" ? reachable.filter(g => !g.sent_at) : reachable;
  const automatic = available[channel];
  const origin = shareOrigin();
  const sample = audience[0] ?? reachable[0];
  const personal = (guest: Guest) => {
    const text = fillMerge(message, guestValues({ first_name: guest.first_name, last_name: guest.last_name, name: guest.full_name }, { first_name: "", last_name: "", name: "" }));
    const url = origin + personalPath(guest.token);
    return /\{link\}/.test(text) ? text.replace(/\{link\}/g, url) : text.trim() + "\n" + url;
  };
  function insert(token: string) {
    const area = box.current;
    const start = area?.selectionStart ?? message.length, end = area?.selectionEnd ?? message.length;
    setMessage(message.slice(0, start) + token + message.slice(end));
    requestAnimationFrame(() => { area?.focus(); area?.setSelectionRange(start + token.length, start + token.length); });
  }
  async function sendAll() {
    setError(""); setFinished(false);
    const ids = audience.map(g => g.id);
    if (!ids.length) return;
    const session = (await supabase()!.auth.getSession()).data.session;
    if (!session) { setError(t("سجّلوا دخول مرة ثانية.", "Please sign in again.")); return; }
    let done = 0, failed = 0;
    setProgress({ done, failed, total: ids.length });
    for (let i = 0; i < ids.length; i += 25) {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ invitation: event.id, channel, guests: ids.slice(i, i + 25), message, subject }),
      });
      const body = await response.json().catch(() => ({})) as { results?: { ok: boolean }[]; error?: string; skipped?: number };
      if (!response.ok) {
        setError(body.error === "send_quota" ? t("وصلتوا حد الإرسال اليومي. كمّلوا بكرة.", "You've reached today's sending limit. Continue tomorrow.")
          : body.error === "confirm_email" ? t("أكّدوا إيميلكم أول.", "Confirm your email address first.")
          : t("وقف الإرسال. جرّبوا مرة ثانية.", "Sending stopped. Please try again."));
        break;
      }
      for (const result of body.results ?? []) result.ok ? done++ : failed++;
      setProgress({ done, failed, total: ids.length });
      if (body.skipped) { setError(t("وصلتوا حد الإرسال اليومي. الباقي بكرة.", "You've reached today's sending limit. The rest can go tomorrow.")); break; }
    }
    setFinished(true);
    onSent();
  }
  async function markSent(guest: Guest) {
    await supabase()!.from("guests").update({ sent_via: "whatsapp", sent_at: new Date().toISOString(), send_error: null }).eq("id", guest.id);
  }
  const current = queue?.[step];
  useEffect(() => { if (queue && step >= queue.length) onSent(); }, [queue, step]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="send-panel">
    <fieldset className="send-channel"><legend>{t("طريقة الإرسال", "Send by")}</legend>
      {(["whatsapp", "email"] as const).map(c => <label key={c} className={channel === c ? "chosen" : ""}>
        <input type="radio" name={"channel-" + event.id} checked={channel === c} onChange={() => { setChannel(c); setStep(0); setQueue(null); setProgress(null); setFinished(false); }} />
        <Icon name={c === "email" ? "mail" : "chat"} size={18} />
        <b>{c === "email" ? t("إيميل", "Email") : t("واتساب", "WhatsApp")}</b>
        <small>{(n => number(n, ar) + " " + guestWord(n, ar))(guests.filter(g => c === "email" ? g.email : g.phone).length)} · {available[c] ? t("تلقائي", "automatic") : c === "whatsapp" ? t("واحد واحد", "one by one") : t("غير مفعّل", "not set up")}</small>
      </label>)}
    </fieldset>
    <div className="seg" role="group" aria-label={t("لمين", "Who")}>
      <button aria-pressed={who === "new"} onClick={() => { setWho("new"); setStep(0); setQueue(null); }}>{t("اللي ما انرسل لهم", "Not sent yet")} · {number(reachable.filter(g => !g.sent_at).length, ar)}</button>
      <button aria-pressed={who === "all"} onClick={() => { setWho("all"); setStep(0); setQueue(null); }}>{t("الكل", "Everyone")} · {number(reachable.length, ar)}</button>
    </div>
    {channel === "email" && <label className="ctl"><span>{t("عنوان الإيميل", "Email subject")}</span><input value={subject} maxLength={140} dir="auto" onChange={e => setSubject(e.target.value)} /></label>}
    {!(channel === "whatsapp" && automatic) && <>
      <label className="ctl"><span>{t("الرسالة", "Message")}</span><textarea ref={box} rows={5} dir={event.language === "ar" ? "rtl" : "ltr"} value={message} maxLength={1200} onChange={e => setMessage(e.target.value)} /></label>
      <div className="chip-row" role="group" aria-label={t("حقول تتعبى لكل ضيف", "Fields filled in for each guest")}>
        {(Object.keys(mergeLabels) as (keyof typeof mergeLabels)[]).map(field => <button key={field} type="button" onClick={() => insert("{" + field + "}")}>+ {mergeLabels[field][ar ? 0 : 1]}</button>)}
        <button type="button" onClick={() => insert("{link}")}>+ {t("رابط الدعوة", "Invitation link")}</button>
      </div>
      {sample && <figure className="message-preview"><figcaption>{t("هكذا توصل لـ ", "How it reaches ")}<bdi>{sample.full_name}</bdi></figcaption><p dir="auto">{personal(sample)}</p></figure>}
    </>}
    {channel === "whatsapp" && automatic && <p className="panel-hint">{t("واتساب التلقائي يستخدم القالب المعتمد من واتساب للأعمال، مع اسم الضيف ورابطه الخاص.", "Automatic WhatsApp uses your approved WhatsApp Business template, with each guest's name and personal link.")}</p>}
    {isLocalLink(origin) && <p className="guest-warning">{t("الروابط الحين تفتح على جهازكم بس. أرسلوا من الموقع المنشور أو حطوا NEXT_PUBLIC_SITE_URL.", "These links only open on this computer. Send from the live site, or set NEXT_PUBLIC_SITE_URL.")}</p>}
    {channel === "email" && !automatic ? <p className="guest-warning">{t("الإرسال بالإيميل يحتاج إعداد Resend أو SMTP في إعدادات الموقع.", "Email sending needs Resend or SMTP in the site settings.")}</p>
      : automatic ? <>
        <button className="primary send-go" disabled={!audience.length || (!!progress && !finished)} onClick={() => void sendAll()}>
          <Icon name="send" size={16} />{progress && !finished ? t("نرسل…", "Sending…") : t("أرسلوا لـ ", "Send to ") + number(audience.length, ar) + " " + guestWord(audience.length, ar)}
        </button>
        {progress && <div className="send-progress" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done + progress.failed}>
          <span style={{ width: ((progress.done + progress.failed) / progress.total * 100) + "%" }} />
        </div>}
        {progress && <p className="send-count" aria-live="polite"><b key={progress.done} className="pop-in">{number(progress.done, ar)}</b> {t("وصلت", "sent")}{progress.failed ? " · " + number(progress.failed, ar) + t(" ما وصلت", " failed") : ""}</p>}
        {finished && !error && progress && progress.failed === 0 && <SuccessCheck label={t("انرسلت كل الدعوات", "All invitations sent")} />}
      </> : !queue ? <button className="primary send-go" disabled={!audience.length} onClick={() => { setQueue(audience); setStep(0); }}>
        <Icon name="chat" size={16} />{t("ابدأوا الإرسال واحد واحد", "Start sending one by one")} · {number(audience.length, ar)}</button>
      : current ? <div className="wa-queue">
        <p><b key={step} className="pop-in">{number(step + 1, ar)}</b> / {number(queue.length, ar)} · <bdi>{current.full_name}</bdi> <span dir="ltr">{current.phone}</span></p>
        <div className="account-actions">
          <a className="primary" href={whatsAppLink(personal(current), current.phone!)} target="_blank" rel="noopener noreferrer" onClick={() => { void markSent(current); setTimeout(() => setStep(s => s + 1), 400); }}>
            <Icon name="chat" size={16} />{t("افتحوا واتساب", "Open WhatsApp")}</a>
          <button onClick={() => setStep(step + 1)}>{t("تخطي", "Skip")}</button>
        </div>
        <small>{t("يفتح واتساب والرسالة جاهزة. اضغطوا إرسال هناك وارجعوا هنا للي بعده.", "WhatsApp opens with the message ready. Tap send there, then come back for the next guest.")}</small>
      </div> : <SuccessCheck label={t("خلصت القائمة", "That's everyone")} />}
    {error && <p className="field-error shake" role="alert">{error}</p>}
  </div>;
}

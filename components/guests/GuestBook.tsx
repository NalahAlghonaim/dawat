"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase/browser";
import { nameKey, personKeys, type GuestDraft } from "../../lib/guest-import";
import type { Language } from "../../lib/invitation";
import { Icon } from "../Icon";
import { GuestForm } from "./GuestForm";
import { CsvImport } from "./CsvImport";
import { GuestBanner } from "../GuestBanner";
import { withSignUp } from "../GuestBanner";
import { currentHost, guestLimitText, isGuestLimit } from "../../lib/guest-session";

export type GuestListRow = { id: string; name: string; created_at: string };
export type ListGuest = GuestDraft & { id: string; list_id: string; created_at: string };
export const listGuestColumns = "id,list_id,prefix,full_name,first_name,last_name,email,phone,allowed_plus_ones,created_at";

const number = (n: number, ar: boolean) => n.toLocaleString(ar ? "ar-SA" : "en-GB");
const people = (n: number, ar: boolean) => ar ? (n >= 2 && n <= 10 ? "ضيوف" : "ضيف") : n === 1 ? "guest" : "guests";
const pageSize = 40;

// Reads every list and everyone on them. PostgREST returns at most 1,000 rows a request, so people come in pages.
export async function readGuestBook() {
  const client = supabase();
  if (!client) throw Error("connection");
  const lists = await client.from("guest_lists").select("id,name,created_at").order("created_at").order("id");
  if (lists.error) throw lists.error;
  const everyone: ListGuest[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    const page = await client.from("list_guests").select(listGuestColumns).order("created_at").order("id").range(from, from + 999);
    if (page.error) throw page.error;
    everyone.push(...page.data as ListGuest[]);
    if (page.data.length < 1000) break;
  }
  return { lists: lists.data as GuestListRow[], everyone };
}

// Marks people who appear twice, and different people who share an email, a number or a name.
export function repeatMarks(everyone: ListGuest[]) {
  const person = new Map<string, ListGuest[]>(), contact = new Map<string, Set<string>>(), names = new Map<string, Set<string>>();
  for (const g of everyone) {
    personKeys(g).forEach(key => person.set(key, [...(person.get(key) ?? []), g]));
    for (const value of [g.email, g.phone]) if (value) contact.set(value, (contact.get(value) ?? new Set()).add(nameKey(g.full_name)));
    names.set(nameKey(g.full_name), (names.get(nameKey(g.full_name)) ?? new Set()).add(g.id));
  }
  const marks = new Map<string, { twice: boolean; shared: boolean; sameName: boolean }>();
  for (const g of everyone) marks.set(g.id, {
    twice: personKeys(g).some(key => (person.get(key)?.length ?? 0) > 1),
    shared: [g.email, g.phone].some(value => value && (contact.get(value)?.size ?? 0) > 1),
    sameName: (names.get(nameKey(g.full_name))?.size ?? 0) > 1 && !personKeys(g).some(key => (person.get(key)?.length ?? 0) > 1),
  });
  return marks;
}

export function GuestBook({ language }: { language: Language }) {
  const ar = language === "ar", t = (a: string, e: string) => ar ? a : e;
  const [state, setState] = useState<"loading" | "ready" | "failed" | "missing" | "signed-out">("loading");
  const [lists, setLists] = useState<GuestListRow[]>([]);
  const [everyone, setEveryone] = useState<ListGuest[]>([]);
  const [current, setCurrent] = useState<string>("all");
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<"" | "add" | "import" | "new-list" | "rename">("");
  const [editing, setEditing] = useState("");
  const [query, setQuery] = useState("");
  const [onlyRepeats, setOnlyRepeats] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const [note, setNote] = useState("");
  const [target, setTarget] = useState("");
  const [guest, setGuest] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const client = supabase();
      if (!client) throw Error("connection");
      const user = await currentHost(sessionStorage.getItem("dawat-signed-out") !== "1");
      if (!user) { if (alive) setState("signed-out"); return; }
      if (alive) setGuest(user.guest);
      const book = await readGuestBook();
      if (!alive) return;
      setLists(book.lists); setEveryone(book.everyone); setState("ready");
      setCurrent(id => id === "all" || book.lists.some(l => l.id === id) ? id : "all");
    })().catch(error => {
      if (!alive) return;
      setState(/42P01|PGRST205/.test(String(error?.code ?? "")) ? "missing" : "failed");
    });
    return () => { alive = false; };
  }, [revision]);
  const reload = () => setRevision(n => n + 1);
  const list = lists.find(l => l.id === current);
  const listName = (id: string) => lists.find(l => l.id === id)?.name ?? "";
  const marks = useMemo(() => repeatMarks(everyone), [everyone]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    everyone.forEach(g => map.set(g.list_id, (map.get(g.list_id) ?? 0) + 1));
    return map;
  }, [everyone]);
  const inView = useMemo(() => everyone.filter(g => current === "all" || g.list_id === current), [everyone, current]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inView.filter(g => (!onlyRepeats || Object.values(marks.get(g.id) ?? {}).some(Boolean))
      && (!q || [g.full_name, g.email, g.phone, g.prefix].some(v => v?.toLowerCase().includes(q))));
  }, [inView, query, onlyRepeats, marks]);
  const repeats = useMemo(() => inView.filter(g => Object.values(marks.get(g.id) ?? {}).some(Boolean)).length, [inView, marks]);
  const destination = list?.id ?? target ?? "";
  useEffect(() => { setSelected(new Set()); setPage(0); setEditing(""); }, [current]);
  useEffect(() => { if (!target && lists[0]) setTarget(lists[0].id); }, [lists, target]);

  function failure(error: unknown) {
    const text = error && typeof error === "object" && "message" in error ? String(error.message) : "";
    return isGuestLimit(error) ? guestLimitText(ar)
      : /list_limit/.test(text) ? t("الحد ١٠٠ قائمة لكل حساب.", "Each account can have up to 100 lists.")
      : /guest_limit/.test(text) ? t("الحد ١٠٬٠٠٠ ضيف لكل حساب.", "Each account can keep up to 10,000 guests.")
      : t("ما انحفظ. جرّبوا مرة ثانية.", "Could not save. Try again.");
  }
  async function createList(name: string) {
    const clean = name.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!clean) return t("اكتبوا اسم القائمة.", "Name the list.");
    if (lists.some(l => nameKey(l.name) === nameKey(clean))) return t("عندكم قائمة بنفس الاسم.", "You already have a list with that name.");
    const { data, error } = await supabase()!.from("guest_lists").insert({ name: clean }).select("id,name,created_at").single();
    if (error) return failure(error);
    setLists([...lists, data as GuestListRow]); setCurrent(data.id); setMode(""); setNote(t("انشأت القائمة. أضيفوا ضيوفها.", "List created. Now add its guests."));
  }
  async function renameList(name: string) {
    const clean = name.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!clean || !list) return t("اكتبوا اسم القائمة.", "Name the list.");
    const { error } = await supabase()!.from("guest_lists").update({ name: clean }).eq("id", list.id);
    if (error) return failure(error);
    setLists(lists.map(l => l.id === list.id ? { ...l, name: clean } : l)); setMode("");
  }
  async function deleteList() {
    if (!list) return;
    const n = counts.get(list.id) ?? 0;
    if (!window.confirm(t("نحذف قائمة «" + list.name + "» و" + number(n, true) + " " + people(n, true) + " فيها؟ الدعوات اللي انرسلت لهم تبقى.", "Delete the list \"" + list.name + "\" and its " + n + " " + people(n, false) + "? Invitations already sent to them stay."))) return;
    const { error } = await supabase()!.from("guest_lists").delete().eq("id", list.id);
    if (error) { setNote(failure(error)); return; }
    setCurrent("all"); setNote(t("انحذفت القائمة.", "List deleted.")); reload();
  }
  async function addGuests(rows: GuestDraft[], listId: string) {
    if (!listId) return t("اختاروا القائمة أول.", "Choose a list first.");
    const client = supabase()!;
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await client.from("list_guests").insert(rows.slice(i, i + 500).map(g => ({ ...g, list_id: listId })));
      if (error) return failure(error);
    }
    setMode(""); setNote(t("انضاف " + number(rows.length, true) + " " + people(rows.length, true) + " إلى «" + listName(listId) + "».", rows.length + " " + people(rows.length, false) + " added to \"" + listName(listId) + "\"."));
    reload();
  }
  async function saveGuest(id: string, guest: GuestDraft, listId: string) {
    const { error } = await supabase()!.from("list_guests").update({ ...guest, list_id: listId }).eq("id", id);
    if (error) return failure(error);
    setEditing(""); reload();
  }
  async function removeGuests(ids: string[]) {
    const one = ids.length === 1 ? everyone.find(g => g.id === ids[0]) : null;
    if (!window.confirm(one ? t("نحذف " + one.full_name + "؟", "Remove " + one.full_name + "?") : t("نحذف " + number(ids.length, true) + " " + people(ids.length, true) + "؟", "Remove " + ids.length + " " + people(ids.length, false) + "?"))) return;
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await supabase()!.from("list_guests").delete().in("id", ids.slice(i, i + 200));
      if (error) { setNote(failure(error)); return; }
    }
    setSelected(new Set()); reload();
  }
  async function moveGuests(ids: string[], listId: string, copy: boolean) {
    const client = supabase()!;
    if (copy) {
      const rows = everyone.filter(g => ids.includes(g.id)).map(({ id: _id, list_id: _list, created_at: _created, ...rest }) => rest);
      const problem = await addGuests(rows, listId);
      if (problem) setNote(problem);
    } else {
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await client.from("list_guests").update({ list_id: listId }).in("id", ids.slice(i, i + 200));
        if (error) { setNote(failure(error)); return; }
      }
      setNote(t("انتقلوا إلى «" + listName(listId) + "».", "Moved to \"" + listName(listId) + "\"."));
      reload();
    }
    setSelected(new Set());
  }

  if (state === "signed-out") return <section className="account-card host-empty">
    <h2>{t("قوائم ضيوفكم في مكان واحد", "All your guest lists in one place")}</h2>
    <p>{t("سجّلوا دخولكم عشان تحفظون قوائم العائلة والأصدقاء والعمل وترسلون لها أي دعوة.", "Sign in to keep lists for family, friends or work, and send any invitation to them.")}</p>
    <button className="primary" onClick={() => { sessionStorage.removeItem("dawat-signed-out"); reload(); }}>{t("جرّبوا كضيف بدون حساب", "Try it as a guest, no account needed")}</button>
    <a href={"/sign-in?lang=" + language + "&next=" + encodeURIComponent("/guests?lang=" + language)}>{t("دخول أو إنشاء حساب", "Sign in or create an account")}</a>
  </section>;
  if (state === "missing") return <p className="guest-warning" role="alert">{t("قوائم الضيوف تحتاج تحديث قاعدة البيانات. شغّلوا ملف الترحيل الجديد في Supabase.", "Guest lists need the new database update. Run the latest migration in Supabase.")}</p>;
  if (state === "failed") return <p role="alert">{t("ما قدرنا نجيب القوائم. جرّبوا مرة ثانية.", "Lists could not load. Please try again.")} <button onClick={reload}>{t("إعادة المحاولة", "Try again")}</button></p>;
  if (state === "loading") return <div className="host-loading" role="status"><span className="host-loading-mark" aria-hidden="true"><Icon name="users" size={30} /></span>{t("نجيب قوائمكم…", "Loading your lists…")}</div>;

  const visible = shown.slice(page * pageSize, (page + 1) * pageSize);
  const allChecked = visible.length > 0 && visible.every(g => selected.has(g.id));
  const listPicker = (value: string, change: (id: string) => void, label: string) => <label className="ctl"><span>{label}</span>
    <select value={value} onChange={e => change(e.target.value)}>{lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>;
  return <>{guest && <GuestBanner language={language} />}<div className="guest-book">
    <aside className="book-lists" aria-label={t("القوائم", "Lists")}>
      <button className={current === "all" ? "is-current" : ""} aria-current={current === "all" || undefined} onClick={() => setCurrent("all")}>
        <Icon name="users" size={16} /><span>{t("كل الضيوف", "Everyone")}</span><small>{number(everyone.length, ar)}</small></button>
      {lists.map(l => <button key={l.id} className={current === l.id ? "is-current" : ""} aria-current={current === l.id || undefined} onClick={() => setCurrent(l.id)}>
        <span className="book-dot" aria-hidden="true" /><span dir="auto">{l.name}</span><small>{number(counts.get(l.id) ?? 0, ar)}</small></button>)}
      {mode === "new-list" ? <NameForm language={language} label={t("اسم القائمة", "List name")} submit={t("إنشاء", "Create")} onSubmit={createList} onCancel={() => setMode("")} suggestions={lists.length ? [] : ar ? ["العائلة", "الأصدقاء", "العمل"] : ["Family", "Friends", "Work"]} />
        : <button className="book-new" onClick={() => setMode("new-list")}><Icon name="plus" size={16} />{t("قائمة جديدة", "New list")}</button>}
    </aside>
    <section className="book-main account-card" aria-labelledby="book-title">
      <div className="book-head">
        <div><p className="eyebrow">{list ? t("قائمة", "List") : t("كل القوائم", "All lists")}</p><h2 id="book-title" dir="auto">{list?.name ?? t("كل الضيوف", "Everyone")}</h2></div>
        {list && <details className="host-menu"><summary>{t("خيارات القائمة", "List options")}</summary><div>
          <button onClick={() => setMode("rename")}>{t("إعادة تسمية", "Rename")}</button>
          <button className="danger-action" onClick={() => void deleteList()}>{t("حذف القائمة", "Delete list")}</button>
        </div></details>}
      </div>
      {mode === "rename" && list && <NameForm language={language} label={t("الاسم الجديد", "New name")} initial={list.name} submit={t("حفظ", "Save")} onSubmit={renameList} onCancel={() => setMode("")} />}
      <div className="guest-stats">
        <Stat value={inView.length} label={t("ضيف", "Guests")} ar={ar} />
        <Stat value={inView.filter(g => g.email).length} label={t("عندهم إيميل", "With email")} ar={ar} />
        <Stat value={inView.filter(g => g.phone).length} label={t("عندهم جوال", "With phone")} ar={ar} />
        <Stat value={inView.filter(g => !g.email && !g.phone).length} label={t("بالرابط فقط", "Link only")} ar={ar} />
      </div>
      {!lists.length ? <div className="guest-empty">
        <p>{t("سوّوا قائمة لكل مجموعة، مثل العائلة أو الأصدقاء أو زملاء العمل. بعدها ترسلون أي دعوة لقائمة وحدة أو أكثر.", "Make a list for each group, like family, friends or colleagues. Then send any invitation to one list or several.")}</p>
        <button className="primary" onClick={() => setMode("new-list")}><Icon name="plus" size={16} />{t("أول قائمة", "Create your first list")}</button>
      </div> : <>
        <div className="guest-tools" role="group" aria-label={t("أدوات القائمة", "List tools")}>
          <button aria-expanded={mode === "add"} onClick={() => setMode(mode === "add" ? "" : "add")}><Icon name="plus" size={16} />{t("إضافة ضيف", "Add a guest")}</button>
          <button aria-expanded={mode === "import"} onClick={() => setMode(mode === "import" ? "" : "import")}><Icon name="upload" size={16} />{t("استيراد CSV", "Import CSV")}</button>
          <a className="button" href={"/account?lang=" + language}><Icon name="send" size={16} />{t("أرسلوا دعوة لهذي القوائم", "Send an invitation")}</a>
        </div>
        {note && <p className="host-notice" role="status">{withSignUp(note)}</p>}
        {mode === "add" && <GuestForm language={language} submitLabel={t("إضافة", "Add")} onCancel={() => setMode("")} onSubmit={guest => addGuests([guest], destination)}>
          {!list && listPicker(target, setTarget, t("إلى قائمة", "Add to list"))}
        </GuestForm>}
        {mode === "import" && <div className="book-import">
          {!list && listPicker(target, setTarget, t("استيراد إلى قائمة", "Import into list"))}
          <CsvImport language={language} existing={everyone.filter(g => g.list_id === destination)} onSave={rows => addGuests(rows, destination)} onCancel={() => setMode("")} />
        </div>}
        <div className="book-filter">
          <label className="host-search"><span className="sr-only">{t("بحث في الضيوف", "Search guests")}</span><input type="search" value={query} placeholder={t("ابحثوا باسم أو إيميل أو رقم…", "Find a name, email or number…")} onChange={e => { setQuery(e.target.value); setPage(0); }} /></label>
          {repeats > 0 && <button aria-pressed={onlyRepeats} onClick={() => { setOnlyRepeats(!onlyRepeats); setPage(0); }}>{t("المكرر والمتشابه", "Repeats and look-alikes")} · {number(repeats, ar)}</button>}
        </div>
        {selected.size > 0 && <div className="bulk-bar" role="group" aria-label={t("المحددين", "Selected guests")}>
          <b>{number(selected.size, ar)} {t("محدد", "selected")}</b>
          <MoveControl language={language} lists={lists.filter(l => l.id !== current)} onMove={(id, copy) => void moveGuests([...selected], id, copy)} />
          <button className="danger-action" onClick={() => void removeGuests([...selected])}><Icon name="trash" size={15} />{t("حذف", "Remove")}</button>
          <button onClick={() => setSelected(new Set())}>{t("إلغاء التحديد", "Clear")}</button>
        </div>}
        {!inView.length ? <div className="guest-empty"><p>{t("القائمة فاضية. أضيفوا ضيف أو استوردوا ملف CSV.", "This list is empty. Add a guest or import a CSV.")}</p></div>
          : <ul className="guest-rows book-rows">
          <li className="book-rows-head"><label><input type="checkbox" checked={allChecked} onChange={e => setSelected(e.target.checked ? new Set([...selected, ...visible.map(g => g.id)]) : new Set([...selected].filter(id => !visible.some(g => g.id === id))))} /><span className="sr-only">{t("تحديد الكل في الصفحة", "Select all on this page")}</span></label><span>{number(shown.length, ar)} {people(shown.length, ar)}</span></li>
          {visible.map(g => {
            const mark = marks.get(g.id);
            return <li key={g.id} className={editing === g.id ? "is-editing" : ""}>
              <label><input type="checkbox" checked={selected.has(g.id)} onChange={e => { const next = new Set(selected); if (e.target.checked) next.add(g.id); else next.delete(g.id); setSelected(next); }} /><span className="sr-only">{t("تحديد ", "Select ") + g.full_name}</span></label>
              <div className="guest-who"><bdi>{[g.prefix, g.full_name].filter(Boolean).join(" ")}</bdi>
                <small dir="ltr">{[g.email, g.phone].filter(Boolean).join(" · ") || t("بدون إيميل أو رقم", "No email or number")}</small></div>
              <div className="book-tags">
                {current === "all" && <span className="tag" dir="auto">{listName(g.list_id)}</span>}
                {mark?.twice && <span className="tag is-warn" title={t("نفس الشخص موجود أكثر من مرة. ينرسل له مرة وحدة.", "The same person is listed more than once. They get one invitation.")}>{t("مكرر", "Repeated")}</span>}
                {mark?.shared && <span className="tag" title={t("يشارك نفس الإيميل أو الرقم مع ضيف ثاني.", "Shares an email or number with another guest.")}>{t("رقم مشترك", "Shared contact")}</span>}
                {mark?.sameName && <span className="tag" title={t("فيه ضيف ثاني بنفس الاسم وبيانات مختلفة.", "Another guest has the same name with different details.")}>{t("نفس الاسم", "Same name")}</span>}
              </div>
              <div className="guest-actions">
                <button onClick={() => setEditing(editing === g.id ? "" : g.id)} aria-expanded={editing === g.id} aria-label={t("تعديل ", "Edit ") + g.full_name}><Icon name="pen" size={15} /></button>
                <button onClick={() => void removeGuests([g.id])} aria-label={t("حذف ", "Remove ") + g.full_name}><Icon name="trash" size={15} /></button>
              </div>
              {editing === g.id && <EditGuest language={language} guest={g} lists={lists} onCancel={() => setEditing("")} onSave={(guest, listId) => saveGuest(g.id, guest, listId)} />}
            </li>;
          })}
        </ul>}
        {shown.length > pageSize && <div className="account-actions">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("السابق", "Previous")}</button>
          <span>{number(page + 1, ar)} / {number(Math.ceil(shown.length / pageSize), ar)}</span>
          <button disabled={(page + 1) * pageSize >= shown.length} onClick={() => setPage(page + 1)}>{t("التالي", "Next")}</button>
        </div>}
      </>}
    </section>
  </div></>;
}

function Stat({ value, label, ar }: { value: number; label: string; ar: boolean }) {
  return <div className="stat"><b key={value} className="pop-in">{number(value, ar)}</b><span>{label}</span></div>;
}

function EditGuest({ language, guest, lists, onSave, onCancel }: { language: Language; guest: ListGuest; lists: GuestListRow[]; onSave: (guest: GuestDraft, listId: string) => Promise<string | void>; onCancel: () => void }) {
  const [listId, setListId] = useState(guest.list_id);
  const ar = language === "ar";
  return <div className="book-edit"><GuestForm language={language} initial={guest} submitLabel={ar ? "حفظ" : "Save"} onCancel={onCancel} onSubmit={g => onSave(g, listId)}>
    <label className="ctl"><span>{ar ? "القائمة" : "List"}</span><select value={listId} onChange={e => setListId(e.target.value)}>{lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
  </GuestForm></div>;
}

function MoveControl({ language, lists, onMove }: { language: Language; lists: GuestListRow[]; onMove: (id: string, copy: boolean) => void }) {
  const ar = language === "ar";
  const [id, setId] = useState(lists[0]?.id ?? "");
  if (!lists.length) return null;
  return <span className="move-control">
    <select aria-label={ar ? "القائمة" : "List"} value={id} onChange={e => setId(e.target.value)}>{lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
    <button onClick={() => onMove(id, false)}>{ar ? "نقل" : "Move"}</button>
    <button onClick={() => onMove(id, true)}>{ar ? "نسخ" : "Copy"}</button>
  </span>;
}

function NameForm({ language, label, submit, initial = "", suggestions = [], onSubmit, onCancel }: {
  language: Language; label: string; submit: string; initial?: string; suggestions?: string[];
  onSubmit: (name: string) => Promise<string | void>; onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (name: string) => { setBusy(true); const problem = await onSubmit(name); setBusy(false); setError(problem || ""); };
  return <form className="name-form" onSubmit={e => { e.preventDefault(); void run(value); }}>
    <label className="ctl"><span>{label}</span><input autoFocus maxLength={80} dir="auto" value={value} onChange={e => setValue(e.target.value)} /></label>
    {suggestions.length > 0 && <div className="chip-row">{suggestions.map(s => <button key={s} type="button" onClick={() => void run(s)}>+ {s}</button>)}</div>}
    <div className="account-actions"><button type="button" onClick={onCancel}>{language === "ar" ? "إلغاء" : "Cancel"}</button><button className="primary" disabled={busy}>{submit}</button></div>
    {error && <p className="field-error" role="alert">{withSignUp(error)}</p>}
  </form>;
}

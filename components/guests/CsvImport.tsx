"use client";
import { useMemo, useState, type ChangeEvent } from "react";
import { buildGuests, canImport, countries, guessRoles, hasHeader, parseTable, roleLabels, roles, type GuestDraft, type GuestKey, type Role } from "../../lib/guest-import";
import type { Language } from "../../lib/invitation";
import { Icon } from "../Icon";
import { withSignUp } from "../GuestBanner";

const number = (n: number, ar: boolean) => n.toLocaleString(ar ? "ar-SA" : "en-GB");
const people = (n: number, ar: boolean) => ar ? (n >= 2 && n <= 10 ? "ضيوف" : "ضيف") : n === 1 ? "guest" : "guests";

// Reads a CSV or pasted cells, lets the host say what each column holds, then hands back clean guests.
export function CsvImport({ language, existing, onSave, onCancel }: {
  language: Language; existing: GuestKey[]; onSave: (guests: GuestDraft[]) => Promise<string | void>; onCancel?: () => void;
}) {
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
  async function file(change: ChangeEvent<HTMLInputElement>) {
    const chosen = change.target.files?.[0];
    if (!chosen) return;
    if (/\.xlsx?$/i.test(chosen.name)) { setError(t("احفظوا الملف من Excel بصيغة CSV وارفعوه.", "Save the sheet from Excel as CSV, then upload that file.")); setShake(n => n + 1); return; }
    if (chosen.size > 2_000_000) { setError(t("الملف أكبر من ٢ ميجا.", "That file is over 2 MB.")); setShake(n => n + 1); return; }
    load(await chosen.text());
  }
  const width = rows.length ? Math.max(...rows.map(r => r.length)) : 0;
  const ok = canImport(map);
  const result = useMemo(() => rows.length ? buildGuests(rows, header, map, country, existing) : null, [rows, header, map, country, existing]);
  async function save() {
    if (!ok.name || !result?.guests.length) {
      setError(!ok.name ? t("حددوا عمود الاسم.", "Choose which column has the names.") : t("ما فيه ضيوف جاهزين للاستيراد.", "No guests are ready to import."));
      setShake(n => n + 1);
      return;
    }
    setBusy(true); setError("");
    const problem = await onSave(result.guests).catch(() => t("ما انحفظت القائمة. جرّبوا مرة ثانية.", "The list could not be saved. Try again."));
    setBusy(false);
    if (problem) { setError(problem); setShake(n => n + 1); }
  }
  const reasons = result ? {
    name: result.skipped.filter(s => s.reason === "name").length,
    contact: result.guests.filter(g => !g.email && !g.phone).length,
    duplicate: result.skipped.filter(s => s.reason === "duplicate").length,
  } : null;
  return <div className="csv-import">
    {!rows.length ? <>
      <h3>{t("ارفعوا قائمة الضيوف", "Upload your guest list")}</h3>
      <p>{t("من Excel أو Google Sheets اختاروا تحميل بصيغة CSV. يكفي الاسم، والإيميل والجوال اختياريين.", "In Excel or Google Sheets, download the sheet as CSV. A name is enough. Email and phone are optional.")}</p>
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
        <b>{number(result.guests.length, ar)}</b> {people(result.guests.length, ar) + t(" جاهزين", " ready")}
        {reasons!.contact > 0 && <span>{" · " + number(reasons!.contact, ar) + t(" بدون إيميل أو رقم، تقدرون ترسلون لهم الرابط بأنفسكم", " with no email or number, you can share their link yourself")}</span>}
        {reasons!.name > 0 && <span>{" · " + number(reasons!.name, ar) + t(" بدون اسم", " with no name")}</span>}
        {reasons!.duplicate > 0 && <span>{" · " + number(reasons!.duplicate, ar) + t(" مكرر", " repeated")}</span>}
      </p>}
      <div className="account-actions">
        {onCancel && <button onClick={onCancel}>{t("إلغاء", "Cancel")}</button>}
        <button onClick={() => { setRows([]); setMap([]); setPasted(""); }}>{t("ملف ثاني", "Use another file")}</button>
        <button key={shake} className={"primary" + (shake ? " shake" : "")} disabled={busy} onClick={() => void save()}>{busy ? t("نضيفهم…", "Adding…") : t("أضيفوا الضيوف", "Add these guests")}</button>
      </div>
    </>}
    {error && <p key={"e" + shake} className="field-error shake" role="alert">{withSignUp(error)}</p>}
  </div>;
}

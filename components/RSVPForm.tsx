"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "./AccountShell";

export function RSVPForm({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const { language, t } = useAccountLanguage();
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [attending, setAttending] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("dawat-rsvp-" + id);
      if (stored) {
        const draft = JSON.parse(stored);
        setName(typeof draft.name === "string" ? draft.name : "");
        setAttending(draft.attending !== false);
      }
    } catch {}
  }, [id]);
  function remember() {
    try { sessionStorage.setItem("dawat-rsvp-" + id, JSON.stringify({ name, attending })); }
    catch {}
  }
  useEffect(() => {
    let alive = true;
    const client = supabase();
    if (!client) return;
    async function load() {
      const event = await client!.from("invitations").select("title").eq("id", id).eq("published", true).single();
      if (event.error) throw event.error;
      const { data: { user } } = await client!.auth.getUser();
      if (!alive) return;
      setTitle(event.data.title); setError("");
      setSignedIn(!!user && !user.is_anonymous);
      if (user) {
        const result = await client!.from("rsvps").select("name,attending").eq("invitation_id", id).eq("user_id", user.id).maybeSingle();
        if (result.error) throw result.error;
        if (alive && result.data) { setName(result.data.name); setAttending(result.data.attending); }
      }
    }
    load().catch(() => { if (alive) setError(t("الدعوة غير متاحة الآن. جرّبي فتح الرابط من جديد.", "This invitation is unavailable. Try opening the link again.")); });
    return () => { alive = false; };
  }, [id, language]);
  async function respond(event: FormEvent) {
    event.preventDefault();
    const client = supabase();
    if (!client || !title || busy) return;
    setBusy(true); setError("");
    try {
      let { data: { user } } = await client.auth.getUser();
      if (!user) {
        const result = await client.auth.signInAnonymously();
        if (result.error) throw result.error;
        user = result.data.user;
      }
      if (!user) throw Error("auth");
      const { error } = await client.from("rsvps").upsert({
        invitation_id: id, user_id: user.id, name: name.trim(), attending, updated_at: new Date().toISOString(),
      }, { onConflict: "invitation_id,user_id" });
      if (error) throw error;
      setSaved(true);
    } catch { setError(t("تعذّر حفظ ردّك. حاولي مرة ثانية.", "Your reply could not be saved. Please try again.")); }
    finally { setBusy(false); }
  }
  const next = "/rsvp/" + id + "?lang=" + language;
  const Shell = embedded ? InlineShell : AccountShell;
  return <Shell language={language}>
    <section className="account-card">
      <h1>{t("تأكيد الحضور", "RSVP")}</h1>
      <h2>{title}</h2>
      {!supabase() && <p>{t("ردود الضيوف تتوفر بعد توصيل الخدمة.", "Guest replies will be available once the service is connected.")}</p>}
      {saved ? <div role="status">
        <p>{t("وصل ردّك لصاحب الدعوة. شكرًا لك!", "Your reply has been saved for the host. Thank you!")}</p>
        <button onClick={() => setSaved(false)}>{t("تعديل ردّي", "Edit my reply")}</button>
      </div> : <form onSubmit={respond}>
        {!signedIn && <a onClick={remember} href={"/sign-in?lang=" + language + "&next=" + encodeURIComponent(next)}>{t("دخول بحسابي", "Sign in to my account")}</a>}
        <label>{t("الاسم", "Your name")}<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} dir="auto" autoComplete="name" /></label>
        <fieldset><legend>{t("هل ستحضر؟", "Will you attend?")}</legend>
          <label><input type="radio" name="attendance" checked={attending} onChange={() => setAttending(true)} />{t("سأحضر", "I’ll attend")}</label>
          <label><input type="radio" name="attendance" checked={!attending} onChange={() => setAttending(false)} />{t("أعتذر عن الحضور", "I can’t attend")}</label>
        </fieldset>
        <button className="primary" disabled={busy || !title || !name.trim()}>{busy ? t("جارٍ الحفظ…", "Saving…") : signedIn ? t("تأكيد الرد", "Confirm reply") : t("المتابعة كضيف وتأكيد الرد", "Continue as guest and confirm")}</button>
      </form>}
      <p role="alert">{error}</p>
    </section>
  </Shell>;
}

function InlineShell({ children }: { children: ReactNode; language: "ar" | "en" }) { return <div className="inline-rsvp">{children}</div>; }

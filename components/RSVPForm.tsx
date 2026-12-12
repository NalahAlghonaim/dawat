"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "./AccountShell";

export function RSVPForm({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const { language, t } = useAccountLanguage();
  const [title, setTitle] = useState("");
  const [plusOnes, setPlusOnes] = useState(0);
  const [maxPlusOnes, setMaxPlusOnes] = useState(0);
  const [closed, setClosed] = useState(false);
  const [name, setName] = useState("");
  const [attending, setAttending] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasReply, setHasReply] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("dawat-rsvp-" + id);
      if (stored) {
        const draft = JSON.parse(stored);
        setName(typeof draft.name === "string" ? draft.name : "");
        setAttending(draft.attending !== false);
        if (Number.isInteger(draft.plusOnes) && draft.plusOnes >= 0 && draft.plusOnes <= 10) setPlusOnes(draft.plusOnes);
      }
    } catch {}
  }, [id]);
  function remember() {
    try { sessionStorage.setItem("dawat-rsvp-" + id, JSON.stringify({ name, attending, plusOnes })); }
    catch {}
  }
  useEffect(() => {
    let alive = true;
    const client = supabase();
    if (!client) return;
    async function load() {
      const event = await client!.from("invitations").select("title,max_plus_ones,rsvp_deadline,rsvp_closed").eq("id", id).eq("published", true).single();
      if (event.error) throw event.error;
      const { data: { user } } = await client!.auth.getUser();
      if (!alive) return;
      setTitle(event.data.title); setError("");
      setMaxPlusOnes(event.data.max_plus_ones);
      setClosed(event.data.rsvp_closed || !!event.data.rsvp_deadline && Date.parse(event.data.rsvp_deadline) <= Date.now());
      setSignedIn(!!user && !user.is_anonymous);
      if (user) {
        const result = await client!.from("rsvps").select("name,attending,plus_ones").eq("invitation_id", id).eq("user_id", user.id).maybeSingle();
        if (result.error) throw result.error;
        if (alive && result.data) { setName(result.data.name); setAttending(result.data.attending); setPlusOnes(result.data.plus_ones); setHasReply(true); }
      }
    }
    load().catch(() => { if (alive) setError(t("الدعوة غير متاحة الآن. جرّبي فتح الرابط من جديد.", "This invitation is unavailable. Try opening the link again.")); });
    return () => { alive = false; };
  }, [id, language]);
  async function respond(event: FormEvent) {
    event.preventDefault();
    const client = supabase();
    if (!client || !title || busy || closed) return;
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
        invitation_id: id, user_id: user.id, name: name.trim(), attending, plus_ones: attending ? plusOnes : 0, updated_at: new Date().toISOString(),
      }, { onConflict: "invitation_id,user_id" });
      if (error) throw error;
      setSaved(true); setHasReply(true);
    } catch (error) {
      const message = error && typeof error === "object" && "message" in error ? String(error.message) : "";
      setError(/rsvp_closed/.test(message) ? t("أُغلقت الردود على هذه الدعوة.", "RSVPs for this invitation are closed.")
        : /event_full/.test(message) ? t("اكتمل عدد الحضور. تواصلي مع صاحب الدعوة.", "The event is full. Please contact the host.")
        : /party_limit/.test(message) ? t("راجعي عدد المرافقين المسموح.", "Check the number of plus-ones allowed.")
        : t("تعذّر حفظ ردّك. حاولي مرة ثانية.", "Your reply could not be saved. Please try again."));
    }
    finally { setBusy(false); }
  }
  async function removeReply() {
    if (!window.confirm(t("حذف اسمك وردّك من هذه الدعوة؟", "Delete your name and reply from this invitation?"))) return;
    setBusy(true); setError("");
    try {
      const client = supabase()!;
      const { data: { user } } = await client.auth.getUser();
      if (!user) throw Error("auth");
      const result = await client.from("rsvps").delete().eq("invitation_id", id).eq("user_id", user.id);
      if (result.error) throw result.error;
      setSaved(false); setHasReply(false); setName(""); setPlusOnes(0);
      try { sessionStorage.removeItem("dawat-rsvp-" + id); } catch {}
    } catch { setError(t("تعذّر حذف ردّك. حاولي مرة أخرى.", "Your reply could not be deleted. Try again.")); }
    finally { setBusy(false); }
  }
  const next = "/rsvp/" + id + "?lang=" + language;
  const Shell = embedded ? InlineShell : AccountShell;
  return <Shell language={language}>
    <section className="account-card">
      <h1>{t("تأكيد الحضور", "RSVP")}</h1>
      <h2>{title}</h2>
      {!supabase() && <p>{t("ردود الضيوف تتوفر بعد توصيل الخدمة.", "Guest replies will be available once the service is connected.")}</p>}
      {closed ? <p role="status">{t("أُغلقت الردود على هذه الدعوة.", "RSVPs for this invitation are closed.")}</p> : saved ? <div role="status">
        <p>{t("وصل ردّك لصاحب الدعوة. شكرًا لك!", "Your reply has been saved for the host. Thank you!")}</p>
        <button onClick={() => setSaved(false)}>{t("تعديل ردّي", "Edit my reply")}</button>
      </div> : <form onSubmit={respond}>
        {!signedIn && <a onClick={remember} href={"/sign-in?lang=" + language + "&next=" + encodeURIComponent(next)}>{t("دخول بحسابي", "Sign in to my account")}</a>}
        <label>{t("الاسم", "Your name")}<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} dir="auto" autoComplete="name" /></label>
        <fieldset><legend>{t("هل ستحضر؟", "Will you attend?")}</legend>
          <label><input type="radio" name="attendance" checked={attending} onChange={() => setAttending(true)} />{t("سأحضر", "I’ll attend")}</label>
          <label><input type="radio" name="attendance" checked={!attending} onChange={() => setAttending(false)} />{t("أعتذر عن الحضور", "I can’t attend")}</label>
        </fieldset>
        {attending && maxPlusOnes > 0 && <label>{t("عدد المرافقين", "Number of plus-ones")}
          <input type="number" min={0} max={maxPlusOnes} value={plusOnes} onChange={event => setPlusOnes(event.target.valueAsNumber)} required />
        </label>}
        <button className="primary" disabled={busy || !title || !name.trim()}>{busy ? t("جارٍ الحفظ…", "Saving…") : signedIn ? t("تأكيد الرد", "Confirm reply") : t("المتابعة كضيف وتأكيد الرد", "Continue as guest and confirm")}</button>
      </form>}
      {hasReply && <button disabled={busy} onClick={() => void removeReply()}>{t("حذف اسمي وردّي", "Delete my name and reply")}</button>}
      <p role="alert">{error}</p>
      {!embedded && <a className="rsvp-return" href={"/i/" + id + "?lang=" + language}>{t("العودة للدعوة", "Back to invitation")}</a>}
    </section>
  </Shell>;
}

function InlineShell({ children }: { children: ReactNode; language: "ar" | "en" }) { return <div className="inline-rsvp">{children}</div>; }

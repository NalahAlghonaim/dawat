"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase/browser";
import { AccountShell, useAccountLanguage } from "./AccountShell";

export function RSVPForm({ id, embedded = false, token }: { id: string; embedded?: boolean; token?: string }) {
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
      if (token) {
        const result = await client!.rpc("guest_invitation", { p_token: token });
        if (result.error || !result.data) throw result.error ?? Error("missing");
        const guest = result.data as { title: string; name: string; max_plus_ones: number; closed: boolean; attending: boolean | null; plus_ones: number; replied_at: string | null };
        if (!alive) return;
        setTitle(guest.title); setName(guest.name); setMaxPlusOnes(guest.max_plus_ones); setClosed(guest.closed); setError("");
        if (guest.replied_at) { setAttending(!!guest.attending); setPlusOnes(guest.plus_ones); setHasReply(true); }
        return;
      }
      let summary = await client!.rpc("invitation_summary", { p_invitation: id });
      if (summary.error?.code === "PGRST202") {
        const legacy = await client!.from("invitations").select("title,max_plus_ones,rsvp_deadline,rsvp_closed").eq("id", id).eq("published", true).single();
        summary = { ...legacy, data: legacy.data } as typeof summary;
      }
      if (summary.error || !summary.data) throw summary.error ?? Error("missing");
      const event = { data: summary.data as { title: string; max_plus_ones: number; rsvp_deadline: string | null; rsvp_closed: boolean } };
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
    load().catch(() => { if (alive) setError(t("الدعوة ما فتحت الحين. جرّبوا تفتحون الرابط مرة ثانية.", "This invitation is unavailable. Try opening the link again.")); });
    return () => { alive = false; };
  }, [id, language, token]);
  async function respond(event: FormEvent) {
    event.preventDefault();
    const client = supabase();
    if (!client || !title || busy || closed) return;
    setBusy(true); setError("");
    try {
      if (token) {
        const { error } = await client.rpc("guest_reply", { p_token: token, p_attending: attending, p_plus_ones: attending ? plusOnes : 0 });
        if (error) throw error;
        setSaved(true); setHasReply(true);
        return;
      }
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
      setError(/rsvp_closed/.test(message) ? t("الردود على هالدعوة انقفلت.", "RSVPs for this invitation are closed.")
        : /event_full/.test(message) ? t("العدد اكتمل. تواصلوا مع صاحب الدعوة.", "The event is full. Please contact the host.")
        : /party_limit/.test(message) ? t("راجعوا عدد المرافقين المسموح.", "Check the number of plus-ones allowed.")
        : t("ما انحفظ الرد. جرّبوا مرة ثانية.", "Your reply could not be saved. Please try again."));
    }
    finally { setBusy(false); }
  }
  async function removeReply() {
    if (!window.confirm(t("نحذف الاسم والرد من هالدعوة؟", "Delete your name and reply from this invitation?"))) return;
    setBusy(true); setError("");
    try {
      const client = supabase()!;
      const { data: { user } } = await client.auth.getUser();
      if (!user) throw Error("auth");
      const result = await client.from("rsvps").delete().eq("invitation_id", id).eq("user_id", user.id);
      if (result.error) throw result.error;
      setSaved(false); setHasReply(false); setName(""); setPlusOnes(0);
      try { sessionStorage.removeItem("dawat-rsvp-" + id); } catch {}
    } catch { setError(t("ما انحذف الرد. جرّبوا مرة ثانية.", "Your reply could not be deleted. Try again.")); }
    finally { setBusy(false); }
  }
  const next = "/rsvp/" + id + "?lang=" + language;
  const Shell = embedded ? InlineShell : AccountShell;
  return <Shell language={language}>
    <section className="account-card">
      <h1>{t("تأكيد الحضور", "RSVP")}</h1>
      <h2>{title}</h2>
      {!supabase() && <p>{t("الردود مو متاحة حاليًا.", "Guest replies will be available once the service is connected.")}</p>}
      {closed ? <p role="status">{t("الردود على هالدعوة انقفلت.", "RSVPs for this invitation are closed.")}</p> : saved ? <div role="status">
        <p>{t("وصل ردّكم لصاحب الدعوة. شكرًا!", "Your reply has been saved for the host. Thank you!")}</p>
        <button onClick={() => setSaved(false)}>{t("تعديل الرد", "Edit my reply")}</button>
      </div> : <form onSubmit={respond}>
        {!signedIn && !token && <a onClick={remember} href={"/sign-in?lang=" + language + "&next=" + encodeURIComponent(next)}>{t("الدخول بحساب", "Sign in to my account")}</a>}
        {token ? <p className="rsvp-as">{t("الرد باسم", "Replying as")} <bdi>{name}</bdi></p>
          : <label>{t("الاسم", "Your name")}<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} dir="auto" autoComplete="name" /></label>}
        <fieldset><legend>{t("بتحضرون؟", "Will you attend?")}</legend>
          <label><input type="radio" name="attendance" checked={attending} onChange={() => setAttending(true)} />{t("بحضر إن شاء الله", "I’ll be there")}</label>
          <label><input type="radio" name="attendance" checked={!attending} onChange={() => setAttending(false)} />{t("أعتذر، ما أقدر أحضر", "Sorry, I can’t make it")}</label>
        </fieldset>
        {attending && maxPlusOnes > 0 && <label>{t("عدد المرافقين", "Number of plus-ones")}
          <input type="number" min={0} max={maxPlusOnes} value={plusOnes} onChange={event => setPlusOnes(event.target.valueAsNumber)} required />
        </label>}
        <button className="primary" disabled={busy || !title || !name.trim()}>{busy ? t("نحفظ…", "Saving…") : signedIn || token ? t("تأكيد الرد", "Confirm reply") : t("أكمل بدون حساب وأرسل الرد", "Continue as guest and confirm")}</button>
      </form>}
      {hasReply && !token && <button disabled={busy} onClick={() => void removeReply()}>{t("حذف اسمي وردّي", "Delete my name and reply")}</button>}
      <p role="alert">{error}</p>
      {!embedded && !token && <a className="rsvp-return" href={"/i/" + id + "?lang=" + language}>{t("رجوع للدعوة", "Back to invitation")}</a>}
    </section>
  </Shell>;
}

function InlineShell({ children }: { children: ReactNode; language: "ar" | "en" }) { return <div className="inline-rsvp">{children}</div>; }

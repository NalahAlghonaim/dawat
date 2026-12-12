"use client";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase/browser";
import type { Language } from "../lib/invitation";

export function HostRsvpSettings({ id, language, onSaved }: {
  id: string; language: Language; onSaved: () => void;
}) {
  const ar = language === "ar";
  const [plusOnes, setPlusOnes] = useState(0);
  const [capacity, setCapacity] = useState("");
  const [deadline, setDeadline] = useState("");
  const [closed, setClosed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    supabase()?.from("invitations").select("max_plus_ones,guest_limit,rsvp_deadline,rsvp_closed")
      .eq("id", id).single().then(({ data, error }) => {
        if (!alive) return;
        if (error) { setMessage(ar ? "تعذّر تحميل الإعدادات." : "Settings could not be loaded."); return; }
        setPlusOnes(data.max_plus_ones); setCapacity(data.guest_limit?.toString() ?? "");
        setClosed(data.rsvp_closed);
        if (data.rsvp_deadline) {
          const date = new Date(data.rsvp_deadline);
          setDeadline(new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
        }
        setLoaded(true);
      });
    return () => { alive = false; };
  }, [id, ar]);
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const result = await supabase()!.from("invitations").update({
        max_plus_ones: plusOnes, guest_limit: capacity ? Number(capacity) : null,
        rsvp_deadline: deadline ? new Date(deadline).toISOString() : null, rsvp_closed: closed,
      }).eq("id", id).select("id").single();
      if (result.error) throw result.error;
      setMessage(ar ? "حُفظت إعدادات الردود." : "RSVP settings saved.");
      onSaved();
    } catch { setMessage(ar ? "تعذّر الحفظ. حاولي مرة أخرى." : "Settings could not be saved. Try again."); }
    finally { setBusy(false); }
  }
  return <form className="rsvp-settings" onSubmit={save}>
    <fieldset disabled={!loaded || busy}>
      <legend>{ar ? "إعدادات الردود" : "RSVP settings"}</legend>
      <label>{ar ? "عدد المرافقين لكل رد" : "Plus-ones allowed per reply"}<input type="number" min={0} max={10} value={plusOnes} onChange={event => setPlusOnes(event.target.valueAsNumber)} required /></label>
      <label>{ar ? "إجمالي الحضور (اختياري)" : "Total guest capacity (optional)"}<input type="number" min={1} max={10000} value={capacity} onChange={event => setCapacity(event.target.value)} /></label>
      <label>{ar ? "آخر موعد للرد بتوقيت جهازك" : "RSVP deadline in your device time zone"}<input type="datetime-local" value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
      <label className="check-label"><input type="checkbox" checked={closed} onChange={event => setClosed(event.target.checked)} />{ar ? "إغلاق الردود الآن" : "Close RSVPs now"}</label>
      <button type="submit" className="primary">{busy ? (ar ? "جارٍ الحفظ…" : "Saving…") : (ar ? "حفظ الإعدادات" : "Save settings")}</button>
    </fieldset>
    <p role="status">{message}</p>
  </form>;
}

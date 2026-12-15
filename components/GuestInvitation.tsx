"use client";
import { useEffect, useRef } from "react";
import { LanguageContext } from "./LanguageContext";
import { RSVPForm } from "./RSVPForm";
import { supabase } from "../lib/supabase/browser";

export function GuestInvitation({ id, title, language, token }: { id: string; title: string; language: "ar" | "en"; token?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const ar = language === "ar";
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source === frame.current?.contentWindow && event.data?.type === "dawat-rsvp") dialog.current?.showModal();
    }
    window.addEventListener("message", receive);
    // A personal link counts as opened once a real browser shows it. Link preview robots run no scripts.
    if (token) void supabase()?.rpc("guest_opened", { p_token: token });
    return () => window.removeEventListener("message", receive);
  }, [token]);
  return <div className="guest-invitation" dir={ar ? "rtl" : "ltr"}>
    <iframe ref={frame} title={title} src={token ? "/g/" + token + "/letter" : "/i/" + id + "/letter"}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerPolicy="no-referrer" />
    <button className="guest-rsvp-button" onClick={() => dialog.current?.showModal()}>{ar ? "تأكيد الحضور" : "RSVP"}</button>
    <dialog ref={dialog} className="rsvp-dialog" aria-label={ar ? "تأكيد الحضور" : "RSVP"}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <button autoFocus className="close-rsvp" onClick={() => dialog.current?.close()}>{ar ? "إغلاق" : "Close"}</button>
      <LanguageContext value={language}><RSVPForm id={id} embedded token={token} /></LanguageContext>
    </dialog>
  </div>;
}

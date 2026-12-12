"use client";
import { useState, type FormEvent } from "react";
import { savePersonalTemplate } from "../lib/drafts";
import type { Invitation, Language } from "../lib/invitation";

export function SaveTemplate({ invitation, language }: { invitation: Invitation; language: Language }) {
  const ar = language === "ar";
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      await savePersonalTemplate(invitation, String(new FormData(form).get("name")));
      setMessage(ar ? "حُفظ القالب على هذا الجهاز. تجدينه ضمن قوالبي." : "Template saved on this device under My templates.");
      form.reset();
    } catch { setMessage(ar ? "تعذّر حفظ القالب. راجعي مساحة تخزين الجهاز." : "Template could not be saved. Check device storage."); }
    finally { setBusy(false); }
  }
  return <details className="save-template">
    <summary>{ar ? "حفظ التصميم كقالب" : "Save design as a template"}</summary>
    <form onSubmit={save}>
      <label>{ar ? "اسم القالب" : "Template name"}<input name="name" maxLength={80} required /></label>
      <button type="submit" disabled={busy}>{ar ? "حفظ القالب" : "Save template"}</button>
    </form>
    <p role="status">{message}</p>
  </details>;
}

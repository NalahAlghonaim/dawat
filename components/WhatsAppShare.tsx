"use client";
import { useRef, useState } from "react";
import type { Language } from "../lib/invitation";
import { isLocalLink, whatsAppLink } from "../lib/site";
import { defaultMessage } from "./GuestList";
import { Icon } from "./Icon";

// Press WhatsApp, choose whether to add a message, then go to WhatsApp with it ready to send.
export function WhatsAppShare({ title, url, language, ui }: { title: string; url: string; language: Language; ui: Language }) {
  const t = (a: string, e: string) => ui === "ar" ? a : e;
  const dialog = useRef<HTMLDialogElement>(null);
  const [withMessage, setWithMessage] = useState(true);
  // The message starts in the language the host is using, and they can switch it.
  const [wording, setWording] = useState<Language>(ui);
  const [message, setMessage] = useState(() => defaultMessage(ui, title, false));
  const switchWording = (next: Language) => {
    if (message === defaultMessage(wording, title, false)) setMessage(defaultMessage(next, title, false));
    setWording(next);
  };
  const text = !withMessage ? url : /\{link\}/.test(message) ? message.replace(/\{link\}/g, url) : message.trim() + "\n" + url;
  return <>
    <button type="button" onClick={() => dialog.current?.showModal()}><Icon name="chat" size={15} />{t("واتساب", "WhatsApp")}</button>
    <dialog ref={dialog} className="share-dialog" aria-labelledby={"wa-" + url.length} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <h2 id={"wa-" + url.length}>{t("مشاركة على واتساب", "Share on WhatsApp")}</h2>
      <label className="toggle-ctl"><input type="checkbox" checked={withMessage} onChange={e => setWithMessage(e.target.checked)} /><span>{t("أضيفوا رسالة مع الرابط", "Add a message with the link")}</span></label>
      {withMessage && <>
        <div className="message-head"><span>{t("الرسالة", "Message")}</span>
          <div className="seg" role="group" aria-label={t("لغة الرسالة", "Message language")}>
            <button type="button" aria-pressed={wording === "ar"} onClick={() => switchWording("ar")} lang="ar">عربي</button>
            <button type="button" aria-pressed={wording === "en"} onClick={() => switchWording("en")} lang="en">English</button>
          </div></div>
        <label className="ctl"><span className="sr-only">{t("نص الرسالة", "Message text")}</span><textarea rows={5} dir={wording === "ar" ? "rtl" : "ltr"} value={message} maxLength={1000} onChange={e => setMessage(e.target.value)} /></label>
      </>}
      <figure className="message-preview"><figcaption>{t("هكذا توصل", "This is what they get")}</figcaption><p dir="auto">{text}</p></figure>
      {isLocalLink(url) && <p className="guest-warning">{t("هذا رابط جهازكم، الضيوف ما يقدرون يفتحونه. شاركوا من الموقع المنشور.", "This link points to your computer, so guests can't open it. Share from the live site.")}</p>}
      <div className="account-actions">
        <button type="button" onClick={() => dialog.current?.close()}>{t("إلغاء", "Cancel")}</button>
        <a className="primary" href={whatsAppLink(text)} target="_blank" rel="noopener noreferrer" onClick={() => dialog.current?.close()}><Icon name="chat" size={16} />{t("افتحوا واتساب", "Open WhatsApp")}</a>
      </div>
    </dialog>
  </>;
}

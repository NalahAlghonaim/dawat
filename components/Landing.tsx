"use client";
import { useEffect, useRef, useState } from "react";
import { SiteHeader, SiteFooter } from "./SiteChrome";
import { Icon } from "./Icon";
import type { Language } from "../lib/invitation";
import "../app/landing.css";

export function Landing({ language }: { language: Language }) {
  const ar = language === "ar";
  const t = (a: string, e: string) => ar ? a : e;
  const scene = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState(true);
  const studio = "/studio?lang=" + language;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function preference() { setMotion(!media.matches); }
    preference(); media.addEventListener("change", preference);
    return () => media.removeEventListener("change", preference);
  }, []);
  useEffect(() => {
    // 3D tilt: the card leans a little toward the pointer.
    const node = scene.current;
    if (!node || !motion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const card = node.querySelector<HTMLElement>(".landing-paper")!;
    function lean(event: PointerEvent) {
      const box = node!.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5, y = (event.clientY - box.top) / box.height - .5;
      card.style.setProperty("--tilt-x", (-y * 8).toFixed(2) + "deg");
      card.style.setProperty("--tilt-y", (x * 10).toFixed(2) + "deg");
    }
    function rest() { card.style.setProperty("--tilt-x", "0deg"); card.style.setProperty("--tilt-y", "0deg"); }
    node.addEventListener("pointermove", lean); node.addEventListener("pointerleave", rest);
    return () => { node.removeEventListener("pointermove", lean); node.removeEventListener("pointerleave", rest); rest(); };
  }, [motion]);
  useEffect(() => {
    const node = scene.current;
    if (!node || !motion) return;
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const distance = Math.max(0, Math.min(1, scrollY / (innerHeight * 0.9)));
        node!.style.setProperty("--card-scroll", distance.toFixed(3));
      });
    }
    update(); window.addEventListener("scroll", update, { passive: true });
    return () => { window.removeEventListener("scroll", update); cancelAnimationFrame(frame); node.style.removeProperty("--card-scroll"); };
  }, [motion]);
  const ways: [string, string, string, string][] = [
    [t("من وصفك", "From a few words"), t("اكتبوا وش المناسبة ووش الجو اللي تبونه، وأضيفوا صور تعجبكم. نبني لكم تصميم من مكتبتنا وتعدلون على كل شي فيه.", "Write what the occasion is and the feel you want, and add a picture you like. You get a draft where every word is yours to change."), studio, t("اكتبوا وصفك", "Write a brief")],
    [t("من قالب", "From a template"), t("قوالب للزواج والملكة والتخرج والمواليد. غيّروا الألوان والخط والكلام على راحتك.", "Templates for weddings, engagements, graduations and new babies. Change the colours, lettering and wording."), studio + "&view=templates", t("شوفوا القوالب", "Browse templates")],
    [t("دعوتكم الجاهزة", "Your own card"), t("صممتوها من قبل؟ ارفعوها، ونحطها في ظرف ونحرّكها، وتوصل لضيوفكم مع الموقع والتقويم وتأكيد الحضور.", "Already designed one? Upload it and we'll put it in an envelope, animate it, and send it with the location, calendar and RSVP."), studio + "&view=own", t("ارفعوا دعوتكم", "Upload your card")],
  ];
  const formats: [string, string, string][] = [
    [t("صورة", "Image"), "PNG", t("تنحفظ بالجوال وتنرسل بالواتساب على طول.", "Saves to a phone and sends straight through WhatsApp.")],
    [t("فيديو", "Video"), "MP4", t("الظرف ينفتح مع موسيقى تختارونها، لين ٢٠ ثانية.", "The envelope opens to music you pick, up to 20 seconds.")],
    [t("رابط", "Link"), t("صفحة", "Page"), t("كل ضيف يفتح ظرف باسمه، ويشوف الموقع، ويضيف الموعد لتقويمه، ويأكد حضوره.", "Each guest opens an envelope with their name, finds the location, saves the date and replies.")],
  ];
  return <div className="landing app-frame" dir={ar ? "rtl" : "ltr"} data-motion={motion}>
    <SiteHeader language={language} />
    <main id="page-content" className="landing-main">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-copy">
          <h1 id="landing-title" className="text-reveal"><span><span>{t("كل لمّة حلوة", "Every good gathering")}</span></span>
            <span><span>{t("تبدأ بدعوة.", "starts with an invitation.")}</span></span></h1>
          <p>{t("اكتبوا اللي في بالكم، أو اختاروا قالب، أو ارفعوا دعوتكم الجاهزة. نحطها في ظرف، ونضيف حركة وموسيقى لو تبون، وترسلونها لكل ضيف باسمه بالواتساب أو الإيميل.", "Describe it, pick a template, or upload a card you already have. We put it in an envelope, add motion and music if you want them, and you send it to every guest by name on WhatsApp or email.")}</p>
          <div className="landing-actions">
            <a className="landing-primary" href={studio}>{t("ابدأوا دعوتكم", "Start your invitation")}</a>
            <a className="landing-secondary" href={studio + "&view=own"}>{t("عندي دعوة جاهزة", "I already have a card")}</a>
          </div>
          <p className="landing-note">{t("مجانية وتقدرون تجربون كل شي بدون حساب.", "Free, and you can try everything without an account.")}</p>
        </div>
        <div className="landing-scene" ref={scene}>
          <div className="landing-envelope-back" aria-hidden="true" />
          <figure className="landing-paper" aria-label={t("مثال لدعوة زواج تطلع من الظرف", "An example wedding invitation sliding out of its envelope")}>
            <Icon name="flower" size={44} />
            <p className="landing-invite-label">{t("بكل حب، ندعوكم لحضور", "Together with their families")}</p>
            <p className="landing-invite-names">{t("نورة", "Nora")}<i>{ar ? "و" : "&"}</i>{t("خالد", "Khalid")}</p>
            <p className="landing-invite-body">{t("حفل زواجهم", "invite you to their wedding")}</p>
            <p className="landing-invite-date">{t("الخميس ٥ رجب · ٨ مساءً", "Thursday 5 March · 8 pm")}</p>
          </figure>
          <div className="landing-envelope-front" aria-hidden="true" />
          <button className="landing-motion-toggle" aria-pressed={!motion} onClick={() => setMotion(!motion)}>
            <Icon name={motion ? "pause" : "play"} size={14} />{motion ? t("وقّفوا الحركة", "Pause motion") : t("شغّلوا الحركة", "Play motion")}
          </button>
        </div>
      </section>
      <section className="landing-ways" aria-labelledby="ways-title">
        <h2 id="ways-title">{t("ثلاث طرق تبدون منها", "Three ways to begin")}</h2>
        <ul>{ways.map(([title, body, href, action]) => <li key={href}>
          <h3>{title}</h3><p>{body}</p><a href={href}>{action}<span aria-hidden="true">{ar ? "←" : "→"}</span></a>
        </li>)}</ul>
      </section>
      <section className="landing-send" aria-labelledby="send-title">
        <h2 id="send-title">{t("كل ضيف يوصله اسمه", "Every guest gets their own")}</h2>
        <ol>
          <li><b>{t("ارفعوا القائمة", "Bring your list")}</b><p>{t("ملف CSV من Excel أو Google Sheets. نعرف عمود الاسم والجوال والإيميل، وأنتم تأكدون.", "A CSV from Excel or Google Sheets. We spot the name, phone and email columns, and you confirm.")}</p></li>
          <li><b>{t("الأسماء تنكتب لحالها", "Names fill themselves in")}</b><p>{t("حطوا حقل الاسم في التصميم، وكل ضيف يشوف اسمه على الكرت والظرف.", "Drop a name field into the design and each guest sees their name on the card and the envelope.")}</p></li>
          <li><b>{t("أرسلوا وتابعوا", "Send and follow along")}</b><p>{t("بالواتساب أو الإيميل، وتشوفون مين فتح الدعوة ومين أكّد حضوره.", "By WhatsApp or email, then see who opened it and who is coming.")}</p></li>
        </ol>
      </section>
      <section className="landing-formats" aria-labelledby="formats-title">
        <h2 id="formats-title">{t("وكيف توصل لضيوفكم؟", "And how it reaches your guests")}</h2>
        <dl>{formats.map(([name, kind, body]) => <div key={name}><dt>{name} <small>{kind}</small></dt><dd>{body}</dd></div>)}</dl>
      </section>
      <section className="landing-last">
        <p>{t("ما تحتاجون حساب عشان تجربون.", "You don't need an account to try it.")}</p>
        <a className="landing-primary" href={studio}>{t("ابدأوا الحين", "Start now")}</a>
      </section>
    </main>
    <SiteFooter language={language} />
  </div>;
}

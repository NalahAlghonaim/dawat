import { useEffect, useState } from "react";
import { ArtifactEditor } from "./ArtifactEditor";
import { SaveTemplate } from "./SaveTemplate";
import { CompositionEditor } from "./CompositionEditor";
import { TonePicker } from "./TonePicker";
import { editableComposition, type CompositionField } from "../lib/composition";
import { dateLabel, limits, readableInk, type CalendarDisplay, type Design, type Format, type GuestTone, type Invitation, type Language } from "../lib/invitation";

const textFields = [
  ["title", "عنوان الدعوة", "Heading"], ["names", "الأسماء أو اسم المناسبة", "Names or event name"],
  ["wording", "نص الدعوة", "Invitation wording"], ["date", "التاريخ", "Date"],
  ["time", "الوقت", "Time"], ["venue", "المكان", "Venue"],
] as const;

export function Editor({ inv, ui, onChange, onLanguage, tone, onTone, format, onRedoArt }: {
  inv: Invitation; ui: Language; format: Format; onChange: (i: Invitation) => void; onRedoArt?: () => void;
  onLanguage: (language: Language) => void; tone: GuestTone; onTone?: (tone: GuestTone) => void;
}) {
  const [section, setSection] = useState("text");
  const [field, setField] = useState<CompositionField>("names");
  const t = (ar: string, en: string) => ui === "ar" ? ar : en;
  useEffect(() => {
    function openStyle() { setSection("style"); }
    function select(event: Event) {
      const detail = (event as CustomEvent<{ field?: CompositionField; id?: string }>).detail;
      if (detail.field) { setSection("text"); setField(detail.field); }
      else if (detail.id) setSection("layers");
    }
    window.addEventListener("dawat-open-style", openStyle);
    window.addEventListener("dawat-select-layer", select);
    return () => { window.removeEventListener("dawat-open-style", openStyle); window.removeEventListener("dawat-select-layer", select); };
  }, []);
  useEffect(() => { if (format !== "web" && section === "guest") setSection("text"); }, [format, section]);
  function design(patch: Partial<Design>) {
    const composition = patch.composition ?? inv.design.composition;
    const recolour = (colour?: string) => {
      if (patch.ink && colour === inv.design.ink) return patch.ink;
      if (patch.accent && colour === inv.design.accent) return patch.accent;
      return colour;
    };
    const next = { ...inv.design, ...patch };
    if (composition && !patch.composition && (patch.ink || patch.accent)) {
      next.composition = { ...composition, text: Object.fromEntries(Object.entries(composition.text).map(([key, box]) => [key, { ...box, colour: recolour(box.colour) }])) as typeof composition.text };
    }
    onChange({ ...inv, design: next, artifacts: inv.artifacts?.map(item => ({ ...item, colour: recolour(item.colour) ?? item.colour })) });
  }
  const sections = [["text", t("النص", "Text")], ["layers", t("العناصر", "Elements")], ["style", t("المظهر", "Style")], ...(format === "web" ? [["guest", t("الضيوف", "Guests")]] : [])];
  const ownCard = inv.artworkMode === "card" && Boolean(inv.artwork);
  const selected = textFields.find(([key]) => key === field)!;
  return <div className="invitation-inspector">
    <div className="inspector-heading"><div><h2>{t("عدّلوا على راحتك", "Edit your invitation")}</h2><p>{t("اختاروا النص أو العنصر اللي تبون تغيّرونه.", "Pick the text or element you want to change.")}</p></div></div>
    <div className="inspector-tabs" role="tablist" aria-label={t("أدوات التخصيص", "Customisation tools")}>
      {sections.map(([key, label]) => <button key={key} id={"inspector-tab-" + key} type="button" role="tab" aria-selected={section === key} aria-controls={"inspector-panel-" + key}
        tabIndex={section === key ? 0 : -1} onClick={() => setSection(key)} onKeyDown={event => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const step = (event.key === "ArrowRight" ? 1 : -1) * (ui === "ar" ? -1 : 1);
          const index = event.key === "Home" ? 0 : event.key === "End" ? sections.length - 1 : (sections.findIndex(([id]) => id === section) + step + sections.length) % sections.length;
          setSection(sections[index][0]); document.getElementById("inspector-tab-" + sections[index][0])?.focus();
        }}>{label}</button>)}
    </div>
    {sections.map(([key]) => <div key={key} id={"inspector-panel-" + key} role="tabpanel" aria-labelledby={"inspector-tab-" + key} hidden={section !== key} className="inspector-panel">
      {key === "text" && <>
        <label>{t("اختاروا النص", "Choose text")}<select value={field} onChange={event => setField(event.target.value as CompositionField)}>{textFields.map(([id, ar, en]) => <option key={id} value={id}>{t(ar, en)}{!inv.facts[id] ? t(" · فارغ", " · blank") : ""}</option>)}</select></label>
        <label>{t(selected[1], selected[2])}{field === "wording" ? <textarea dir="auto" rows={3} value={inv.facts[field]} maxLength={limits.wording} placeholder={t("اكتبوا كلام الدعوة…", "Write the invitation wording…")} onChange={event => onChange({ ...inv, facts: { ...inv.facts, [field]: event.target.value } })} />
          : <input dir="auto" type={field === "date" || field === "time" ? field : "text"} value={inv.facts[field]} maxLength={field in limits ? limits[field as keyof typeof limits] : undefined} onChange={event => onChange({ ...inv, facts: { ...inv.facts, [field]: event.target.value } })} />}</label>
        {ownCard ? <p className="inspector-hint">{t("بطاقتك فيها النص من قبل. التفاصيل هنا تطلع لضيوفك في صفحة الدعوة.", "Your card already has its text. These details show on the guest page.")}</p> : <CompositionEditor field={field} language={ui} paper={inv.design.paper} ink={inv.design.ink} composition={editableComposition(inv.design)} change={composition => design({ composition })} />}
        <details className="inspector-disclosure"><summary>{t("لغة الدعوة والتقويم", "Invitation language & calendar")}</summary><div className="inspector-stack">
          <label>{t("لغة النص", "Text language")}<select value={inv.language} onChange={event => onLanguage(event.target.value as Language)}><option value="ar">العربية</option><option value="en">English</option></select></label>
          {onTone && <TonePicker ui={ui} tone={tone} onChange={onTone} />}
          <label>{t("التقويم", "Calendar")}<select value={inv.calendar ?? "gregory"} onChange={event => onChange({ ...inv, calendar: event.target.value as CalendarDisplay })}><option value="gregory">{t("ميلادي", "Gregorian")}</option><option value="islamic-umalqura">{t("هجري · أم القرى", "Hijri · Umm al-Qura")}</option><option value="both">{t("الاثنان", "Both")}</option></select></label>
          {inv.facts.date && <small dir="auto">{dateLabel(inv.facts, inv.language, inv.calendar)}</small>}
          <label>{t("المنطقة الزمنية", "Event time zone")}<select value={inv.timeZone ?? "Asia/Riyadh"} onChange={event => onChange({ ...inv, timeZone: event.target.value })}>{Array.from(new Set([inv.timeZone ?? "Asia/Riyadh", "Asia/Riyadh", "Asia/Dubai", "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "UTC", ...(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [])])).map(zone => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}</select></label>
        </div></details>
      </>}
      {key === "layers" && <ArtifactEditor invitation={inv} language={ui} change={onChange} format={format} />}
      {key === "style" && <>
        {onRedoArt && !ownCard && <div className="redo-art"><button type="button" onClick={onRedoArt}>{t("ارسموا الخلفية من جديد", "Repaint the artwork")}</button><small>{t("نفس الفكرة برسمة ثانية. النص يبقى مثل ما هو.", "Same idea, a fresh painting. Your text stays as it is.")}</small></div>}
        {!ownCard && <><h3>{t("ألوان التصميم", "Design colours")}</h3><div className="inspector-palette">{([["paper", t("الورق", "Paper")], ["ink", t("النص", "Text")], ["accent", t("الزخرفة", "Accent")]] as const).map(([name, label]) => <label key={name}><input type="color" value={inv.design[name]} onChange={event => design({ [name]: event.target.value, ...(name === "paper" && inv.artwork ? { tintArtwork: true } : {}) })} /><span>{label}</span></label>)}</div>
        {readableInk(inv.design.paper, inv.design.ink) !== inv.design.ink && <p className="inspector-hint" role="status">{t("لون النص قريب من الورق. اختاروا لونًا أوضح.", "Text and paper need more contrast for easy reading.")}</p>}
        <div className="inspector-grid"><label>{t("حواف الورق", "Paper edges")}<select value={inv.design.paperShape ?? "rectangle"} onChange={event => design({ paperShape: event.target.value as Design["paperShape"] })}>{[["rectangle", t("مستقيمة", "Straight")], ["rounded", t("ناعمة", "Rounded")], ["arch", t("قوس", "Arched")], ["scalloped", t("متموجة", "Scalloped")], ...(inv.design.paperPath ? [["custom", t("حواف المرجع", "Reference edge")]] : [])].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>{t("التفاصيل", "Detail")}<select value={inv.design.finish ?? "simple"} onChange={event => design({ finish: event.target.value as Design["finish"] })}><option value="simple">{t("بسيطة", "Simple")}</option><option value="frame">{t("إطار", "Frame")}</option><option value="ornament">{t("مزخرفة", "Embellished")}</option></select></label></div></>}
        {format !== "image" && <details className="inspector-disclosure" open><summary>{t("الفتح والظرف", "Opening & envelope")}</summary><div className="inspector-stack">
          <label>{t("طريقة الفتح", "Opening style")}<select value={inv.opening ?? "envelope"} onChange={event => onChange({ ...inv, opening: event.target.value as Invitation["opening"], design: { ...inv.design, presentation: event.target.value === "envelope" ? "stationery" : "card" } })}><option value="envelope">{t("ظرف كلاسيكي", "Classic envelope")}</option><option value="reveal">{t("كشف البطاقة", "Card reveal")}</option><option value="curtain">{t("ستائر", "Curtains")}</option><option value="build">{t("تتكوّن بالتدريج", "Layered build")}</option></select></label>
          <label className="inline-colour">{t("لون الظرف", "Envelope colour")}<input type="color" value={inv.design.envelopeColour ?? inv.design.accent} onChange={event => design({ envelopeColour: event.target.value })} /></label>
          <label className="check-label"><input type="checkbox" checked={Boolean(inv.design.showSeal)} onChange={event => design({ showSeal: event.target.checked })} />{t("ختم دائري اختياري", "Optional round seal")}</label>
        </div></details>}
      </>}
      {key === "guest" && <>
        <h3>{t("تفاصيل تساعد ضيوفك", "Helpful guest details")}</h3>
        <label className="check-label"><input type="checkbox" checked={inv.showCalendar !== false} onChange={event => onChange({ ...inv, showCalendar: event.target.checked })} />{t("إضافة للتقويم", "Add to calendar")}</label>
        <label className="check-label"><input type="checkbox" checked={inv.showLocation !== false} onChange={event => onChange({ ...inv, showLocation: event.target.checked })} />{t("إظهار الموقع", "Show location")}</label>
        <label>{t("رابط الموقع", "Location link")}<input type="url" dir="ltr" placeholder="https://maps.google.com/…" value={inv.locationUrl ?? ""} onChange={event => onChange({ ...inv, locationUrl: event.target.value })} /></label>
        <label>{t("إيميل التواصل (اختياري)", "Contact email (optional)")}<input type="email" dir="ltr" value={inv.facts.rsvp} maxLength={limits.rsvp} onChange={event => onChange({ ...inv, facts: { ...inv.facts, rsvp: event.target.value } })} /></label>
        <p className="inspector-hint">{t("احفظوا الدعوة في حسابك لإنشاء رابط وجمع ردود الحضور.", "Save the invitation to your account to create a link and collect RSVPs.")}</p>
      </>}
    </div>)}
    <SaveTemplate invitation={inv} language={ui} />
  </div>;
}

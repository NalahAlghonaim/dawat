import { ArtifactEditor } from "./ArtifactEditor";
import { SaveTemplate } from "./SaveTemplate";
import { useEffect, useState } from "react";
import { editableComposition, moveMotifText } from "../lib/composition";
import { TonePicker } from "./TonePicker";
import { CompositionEditor } from "./CompositionEditor";
import {
  dateLabel,
  type CalendarDisplay,
  limits,
  readableInk,
  type Design,
  type Finish,
  type Format,
  type GuestTone,
  templates,
  type Invitation,
  type Language,
  type Motif,
} from "../lib/invitation";
export function Editor({
  inv,
  ui,
  onChange,
  onLanguage,
  tone,
  onTone,
  format,
}: {
  inv: Invitation;
  ui: Language;
  format: Format;
  onChange: (i: Invitation) => void;
  onLanguage: (l: Language) => void;
  tone: GuestTone;
  onTone?: (tone: GuestTone) => void;
}) {
  const [section, setSection] = useState("content");
  useEffect(() => {
    function openStyle() { setSection("style"); }
    window.addEventListener("dawat-open-style", openStyle);
    return () => window.removeEventListener("dawat-open-style", openStyle);
  }, []);
  useEffect(() => { if (format !== "web" && section === "guest") setSection("content"); }, [format, section]);
  const t = (a: string, e: string) => (ui === "ar" ? a : e);
  const fields = [
    ["title", "عنوان الدعوة", "Invitation heading"],
    ["names", "الأسماء أو اسم المناسبة", "Names or event name"],
    ["wording", "نص الدعوة", "Invitation wording"],
    ["date", "التاريخ الميلادي", "Gregorian date"],
    ["time", "الوقت", "Time"],
    ["venue", "المكان", "Venue"],
    [
      "rsvp",
      "بريد تأكيد الحضور (اختياري لصفحة الويب)",
      "RSVP email (optional for webpage)",
    ],
  ] as const;
  return (
    <div className="editor-fields">
      <div className="field-top">
        <h2>{t("تخصيص الدعوة", "Customise invitation")}</h2>
        <select
          aria-label={t("لغة الدعوة", "Invitation language")}
          value={inv.language}
          onChange={(e) => onLanguage(e.target.value as Language)}
        >
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className="editor-navigation" role="group" aria-label={t("أقسام التعديل", "Editing sections")}>
        {[
          ["content", t("التفاصيل", "Details")],
          ["style", t("النص والألوان", "Text & colours")],
          ["paper", t("الورق والظرف", "Paper & envelope")],
          ["layers", t("الطبقات", "Layers")],
          ...(format === "web" ? [["guest", t("صفحة الضيف", "Guest page")]] : []),
        ].map(([key, label]) => <button key={key} type="button" aria-pressed={section === key}
          onClick={() => setSection(key)}>{label}</button>)}
      </div>
      <SaveTemplate invitation={inv} language={ui} />
      <div className="editor-section" hidden={section !== "layers"}>
        <ArtifactEditor invitation={inv} language={ui} change={onChange} />
      </div>
      <div className="editor-section" hidden={section !== "content"}>
      {onTone && <TonePicker ui={ui} tone={tone} onChange={onTone} />}
      <div className="fields-grid">
        {fields.map(([k, ar, en]) => (
          <label className={["date", "time"].includes(k) ? "" : "wide"} key={k}>
            {t(ar, en)}
            {k === "wording" ? (
              <textarea
                aria-label={t(ar, en)}
                dir="auto"
                rows={2}
                maxLength={limits.wording}
                value={inv.facts[k]}
                onChange={(e) =>
                  onChange({
                    ...inv,
                    facts: { ...inv.facts, [k]: e.target.value },
                  })
                }
              />
            ) : (
              <input
                aria-label={t(ar, en)}
                type={
                  k === "rsvp"
                    ? "email"
                    : k === "date" || k === "time"
                      ? k
                      : "text"
                }
                dir={k === "rsvp" ? "ltr" : "auto"}
                maxLength={
                  k in limits ? limits[k as keyof typeof limits] : undefined
                }
                value={inv.facts[k]}
                onChange={(e) =>
                  onChange({
                    ...inv,
                    facts: { ...inv.facts, [k]: e.target.value },
                  })
                }
              />
            )}
          </label>
        ))}
        <label className="wide">{t("المنطقة الزمنية للمناسبة", "Event time zone")}
          <select value={inv.timeZone ?? "Asia/Riyadh"} onChange={event => onChange({ ...inv, timeZone: event.target.value })}>
            {Array.from(new Set([inv.timeZone ?? "Asia/Riyadh", "Asia/Riyadh", "Asia/Dubai", "Europe/Paris", "Europe/London", "America/New_York", "America/Los_Angeles", "UTC",
              ...(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [])])).map(zone => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
          </select>
        </label>
        <label className="wide calendar-format">
          {t("التقويم على الدعوة", "Calendar on the invitation")}
          <select value={inv.calendar ?? "gregory"}
            onChange={e => onChange({ ...inv, calendar: e.target.value as CalendarDisplay })}>
            <option value="gregory">{t("ميلادي", "Gregorian")}</option>
            <option value="islamic-umalqura">{t("هجري · أم القرى", "Hijri · Umm al-Qura")}</option>
            <option value="both">{t("ميلادي وهجري", "Gregorian and Hijri")}</option>
          </select>
          {inv.facts.date && <small lang={inv.language} dir="auto">
            {dateLabel(inv.facts, inv.language, inv.calendar)}
          </small>}
        </label>
      </div>
      </div>
      <div className="editor-section" hidden={section !== "style"}>
      <details className="text-customisation" open>
        <summary>{t("تنسيق كل نص", "Style each text block")}</summary>
        <CompositionEditor language={ui} paper={inv.design.paper} ink={inv.design.ink} composition={editableComposition(inv.design)}
          change={composition => onChange({ ...inv, design: { ...inv.design, composition } })} />
      </details>
      <section
        className="palette-editor"
        aria-label={t("ألوان الدعوة", "Invitation colours")}
      >
        <h3>{t("ألوان الدعوة", "Invitation colours")}</h3>
        <div className="swatch-grid">
          {(
            [
              ["paper", "الورق", "Paper"],
              ["ink", "النص", "Text"],
              ["accent", "الزخرفة", "Accent"],
            ] as const
          ).map(([key, a, e]) => (
            <label key={key}>
              <input
                aria-label={t(a, e)}
                type="color"
                value={inv.design[key]}
                onChange={(event) => {
                  const value = event.target.value;
                  const design: Design = { ...inv.design, [key]: value };
                  if (
                    key === "paper" &&
                    inv.artwork &&
                    inv.artworkMode !== "panel"
                  )
                    design.tintArtwork = true;
                  onChange({ ...inv, design });
                }}
              />
              <span>
                {t(a, e)}
                <small dir="ltr">{inv.design[key].toUpperCase()}</small>
              </span>
            </label>
          ))}
        </div>
        {readableInk(inv.design.paper, inv.design.ink) !== inv.design.ink && (
          <small>
            {t(
              "لون النص قريب من لون الورق. لقراءة أوضح، اختاري درجتين أبعد.",
              "Text and paper have low contrast. Choose shades further apart for easier reading.",
            )}
          </small>
        )}
        {inv.artwork && inv.artworkMode !== "panel" && (
          <small>
            {t(
              "تغيير لون الورق يضيف طبقة لون خفيفة فوق الخلفية.",
              "Changing the paper colour adds a light tint to the background artwork.",
            )}
          </small>
        )}
        <div
          className="finish-control"
          role="group"
          aria-label={t("تفاصيل التصميم", "Design detail")}
        >
          {(
            [
              ["simple", "بسيط", "Simple"],
              ["frame", "بإطار", "Framed"],
              ["ornament", "مزخرف", "Embellished"],
            ] as const
          ).map(([id, a, e]) => (
            <button
              key={id}
              aria-pressed={(inv.design.finish ?? "simple") === id}
              onClick={() =>
                onChange({
                  ...inv,
                  design: { ...inv.design, finish: id as Finish },
                })
              }
            >
              {t(a, e)}
            </button>
          ))}
        </div>
      </section>
      <details className="appearance">
        <summary>{t("الخط والتكوين", "Type and composition")}</summary>
        <div className="fields-grid">
          <label>
            {t("الخط", "Typeface")}
            <select
              value={inv.design.font}
              onChange={(e) =>
                onChange({
                  ...inv,
                  design: {
                    ...inv.design,
                    font: e.target.value as Design["font"],
                  },
                })
              }
            >
              <option value="classic">{t("كلاسيكي", "Classic")}</option>
              <option value="modern">{t("معاصر", "Modern")}</option>
              <option value="kufi">{t("ريم كوفي", "Reem Kufi")}</option>
              <option value="ruqaa">{t("عارف رقعة", "Aref Ruqaa")}</option>
            </select>
          </label>
          <label>
            {t("موضع الرسم", "Artwork position")}
            <select
              disabled={!!inv.artwork || (!!inv.design.composition && !inv.design.composition.useMotif)}
              value={inv.design.layout}
              onChange={(e) =>
                onChange({
                  ...inv,
                  design: {
                    ...inv.design,
                    layout: e.target.value as "ground" | "crown",
                    composition: inv.design.composition
                      ? moveMotifText(inv.design.composition, e.target.value === "crown")
                      : undefined,
                  },
                })
              }
            >
              <option value="ground">{t("أسفل الدعوة", "At the foot")}</option>
              <option value="crown">{t("أعلى الدعوة", "At the head")}</option>
            </select>
          </label>
          <label className="wide">
            {t("الرسم", "Illustration")}
            <select
              value={inv.artwork ? "custom" : inv.design.composition && !inv.design.composition.useMotif ? "composition" : inv.design.motif}
              onChange={(e) =>
                onChange({
                  ...inv,
                  artwork: null,
                  artworkMode: undefined,
                  foreground: undefined,
                  design: {
                    ...inv.design,
                    motif: e.target.value as Motif,
                    composition: inv.design.composition ? { ...inv.design.composition, useMotif: true, decoration: [] } : undefined,
                  },
                })
              }
            >
              {inv.design.composition && !inv.design.composition.useMotif && !inv.artwork && (
                <option value="composition">{t("رسوم أصلية", "Original vector artwork")}</option>
              )}
              {inv.artwork && (
                <option value="custom">
                  {t("الرسمة المولّدة", "Generated artwork")}
                </option>
              )}
              {templates.filter((tmp, index) => templates.findIndex(other => other.design.motif === tmp.design.motif) === index).map((tmp) => (
                <option key={tmp.key} value={tmp.design.motif}>
                  {tmp[ui]}
                </option>
              ))}
              <option value="chandelier">{t("ثريّا", "Chandelier")}</option>
            </select>
          </label>
        </div>
        {format !== "image" && !inv.artwork && (!inv.design.composition || inv.design.composition.useMotif) && inv.design.motif !== "plain" && (
          <div className="fields-grid motion-fields">
            <label>
              {t("حركة الزخرفة", "Ornament motion")}
              <select value={inv.design.ornamentMotion ?? "still"} onChange={event => onChange({
                ...inv, design: { ...inv.design, ornamentMotion: event.target.value as Design["ornamentMotion"] },
              })}>
                <option value="still">{t("ثابتة", "Still")}</option>
                <option value="descend">{t("تنسدل", "Descend")}</option>
                <option value="float">{t("تتمايل", "Float")}</option>
                <option value="pulse">{t("تنبض", "Pulse")}</option>
              </select>
            </label>
            <label className="check-label">
              <input type="checkbox" checked={Boolean(inv.design.ornamentGlow)} onChange={event => onChange({
                ...inv, design: { ...inv.design, ornamentGlow: event.target.checked },
              })} />
              {t("وهج خفيف", "Soft glow")}
            </label>
          </div>
        )}

      </details>
      </div>
      <div className="editor-section" hidden={section !== "paper"}>
      <section className="web-options">
        <h3>{t("الورق والظرف", "Paper and envelope")}</h3>
        <label>{t("شكل الدعوة", "Presentation")}
          <select value={inv.design.presentation ?? "card"} onChange={event => onChange({ ...inv, design: { ...inv.design, presentation: event.target.value as Design["presentation"] } })}>
            <option value="card">{t("بطاقة", "Card")}</option>
            <option value="stationery">{t("ورقة تخرج من ظرف", "Paper slides out of an envelope")}</option>
          </select>
        </label>
        <label>{t("حواف الورق", "Paper edges")}
          <select value={inv.design.paperShape ?? "rectangle"} onChange={event => onChange({ ...inv, design: { ...inv.design, paperShape: event.target.value as Design["paperShape"] } })}>
            <option value="rectangle">{t("مستقيمة", "Straight")}</option>
            <option value="rounded">{t("زوايا مستديرة", "Rounded")}</option>
            <option value="arch">{t("قوس", "Arched")}</option>
            <option value="scalloped">{t("حواف متموجة", "Scalloped")}</option>
            {inv.design.paperPath && <option value="custom">{t("حواف من المرجع", "Custom reference edge")}</option>}
          </select>
        </label>
        <label className="check-label"><input type="checkbox" checked={Boolean(inv.design.showSeal)}
          onChange={event => onChange({ ...inv, design: { ...inv.design, showSeal: event.target.checked } })} />{t("إضافة ختم دائري", "Add a plain round seal")}</label>
        <label>{t("لون الظرف", "Envelope colour")}<input type="color" value={inv.design.envelopeColour ?? inv.design.accent} onChange={event => onChange({ ...inv, design: { ...inv.design, envelopeColour: event.target.value } })} /></label>
      </section>
      </div>
      <div className="editor-section" hidden={section !== "guest"}>
      {format === "web" && <section className="web-options">
        <h3>{t("تجربة الضيف", "Guest experience")}</h3>
        <label>{t("طريقة فتح الدعوة", "Opening style")}
          <select value={inv.opening ?? "envelope"} onChange={event => onChange({ ...inv, opening: event.target.value as Invitation["opening"] })}>
            <option value="envelope">{t("ظرف", "Envelope")}</option>
            <option value="reveal">{t("بطاقة تنكشف", "Card reveal")}</option>
            <option value="curtain">{t("ستائر", "Curtains")}</option>
            <option value="build">{t("تظهر بالتدريج", "Build up")}</option>
          </select>
        </label>
        <label className="check-label"><input type="checkbox" checked={inv.showCalendar !== false} onChange={event => onChange({ ...inv, showCalendar: event.target.checked })} />{t("إضافة للتقويم", "Add to calendar")}</label>
        <label className="check-label"><input type="checkbox" checked={inv.showLocation !== false} onChange={event => onChange({ ...inv, showLocation: event.target.checked })} />{t("إظهار الموقع", "Show location")}</label>
        <label>{t("رابط الموقع (اختياري)", "Location link (optional)")}<input type="url" dir="ltr" placeholder="https://maps.google.com/…" value={inv.locationUrl ?? ""} onChange={event => onChange({ ...inv, locationUrl: event.target.value })} /></label>
      </section>}
      </div>
    </div>
  );
}

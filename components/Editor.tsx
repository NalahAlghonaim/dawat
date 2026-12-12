import { CompositionEditor } from "./CompositionEditor";
import {
  limits,
  readableInk,
  type Design,
  type Finish,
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
}: {
  inv: Invitation;
  ui: Language;
  onChange: (i: Invitation) => void;
  onLanguage: (l: Language) => void;
}) {
  const t = (a: string, e: string) => (ui === "ar" ? a : e);
  const fields = [
    ["title", "عنوان الدعوة", "Invitation heading"],
    ["names", "الأسماء أو اسم المناسبة", "Names or event name"],
    ["wording", "نص الدعوة", "Invitation wording"],
    ["date", "التاريخ الميلادي", "Gregorian date"],
    ["time", "الوقت بتوقيت الرياض", "Time in Riyadh"],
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
        <h2>{t("نص الدعوة", "Invitation text")}</h2>
        <select
          aria-label={t("لغة الدعوة", "Invitation language")}
          value={inv.language}
          onChange={(e) => onLanguage(e.target.value as Language)}
        >
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </select>
      </div>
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
      </div>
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
                    font: e.target.value as "classic" | "modern",
                  },
                })
              }
            >
              <option value="classic">{t("كلاسيكي", "Classic")}</option>
              <option value="modern">{t("معاصر", "Modern")}</option>
            </select>
          </label>
          <label>
            {t("موضع الرسم", "Artwork position")}
            <select
              disabled={!!inv.artwork || !!inv.design.composition}
              value={inv.design.layout}
              onChange={(e) =>
                onChange({
                  ...inv,
                  design: {
                    ...inv.design,
                    layout: e.target.value as "ground" | "crown",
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
              value={inv.artwork ? "custom" : inv.design.composition ? "composition" : inv.design.motif}
              onChange={(e) =>
                onChange({
                  ...inv,
                  artwork: null,
                  design: { ...inv.design, motif: e.target.value as Motif, composition: undefined },
                })
              }
            >
              {inv.design.composition && !inv.artwork && (
                <option value="composition">{t("رسوم أصلية", "Original vector artwork")}</option>
              )}
              {inv.artwork && (
                <option value="custom">
                  {t("الرسمة المولّدة", "Generated artwork")}
                </option>
              )}
              {templates.map((tmp) => (
                <option key={tmp.key} value={tmp.design.motif}>
                  {tmp[ui]}
                </option>
              ))}
              <option value="plain">{t("من دون رسم", "Type only")}</option>
            </select>
          </label>
        </div>
        {inv.design.composition && (
          <CompositionEditor language={ui} composition={inv.design.composition}
            change={composition => onChange({ ...inv, design: { ...inv.design, composition } })} />
        )}
      </details>
    </div>
  );
}

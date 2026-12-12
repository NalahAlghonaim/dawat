import { useState } from "react";
import { minimumTextBoxes, type Composition, type CompositionField, type TextPlacement } from "../lib/composition";
import { readableInk, type Language } from "../lib/invitation";

export function CompositionEditor({
  composition,
  language,
  change,
  paper,
  ink,
}: {
  composition: Composition;
  language: Language;
  paper: string;
  ink: string;
  change: (composition: Composition) => void;
}) {
  const [field, setField] = useState<CompositionField>("names");
  const t = (ar: string, en: string) => language === "ar" ? ar : en;
  const box = composition.text[field];
  const fields: [CompositionField, string, string][] = [
    ["title", "العنوان", "Heading"],
    ["names", "الأسماء", "Names"],
    ["wording", "نص الدعوة", "Wording"],
    ["date", "التاريخ", "Date"],
    ["time", "الوقت", "Time"],
    ["venue", "المكان", "Venue"],
  ];
  function edit(patch: Partial<TextPlacement>) {
    const next = { ...box, ...patch };
    next.x = Math.max(24 + next.width / 2, Math.min(next.x, 516 - next.width / 2));
    next.y = Math.max(24 + next.height / 2, Math.min(next.y, 936 - next.height / 2));
    change({
      ...composition,
      text: { ...composition.text, [field]: next },
    });
  }
  return (
    <div className="composition-editor">
      <label>{t("تعديل موضع النص", "Adjust text placement")}
        <select value={field} onChange={event => setField(event.target.value as CompositionField)}>
          {fields.map(([id, ar, en]) => <option key={id} value={id}>{t(ar, en)}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => edit({ x: 270, align: "center" })}>{t("توسيط النص", "Centre text")}</button>
      <label>{t("لون النص", "Text colour")}
        <input type="color" value={box.colour ?? ink} onChange={event => edit({ colour: event.target.value })} />
      </label>
      {readableInk(paper, box.colour ?? ink) !== (box.colour ?? ink) && <p role="status">{t("تباين النص منخفض. اختاري لونًا أوضح.", "Text contrast is low. Choose a clearer colour.")}</p>}
      <button type="button" onClick={() => edit({ colour: undefined, font: undefined })}>{t("ألوان وخط التصميم", "Use design colour and font")}</button>
      <label>{t("خط النص", "Text font")}
        <select value={box.font ?? ""} onChange={event => edit({ font: (event.target.value || undefined) as TextPlacement["font"] })}>
          <option value="">{t("خط التصميم", "Design font")}</option>
          <option value="classic">Amiri / Georgia</option><option value="modern">Plex Arabic</option>
          <option value="kufi">Reem Kufi</option><option value="ruqaa">Aref Ruqaa</option>
        </select>
      </label>
      <label>{t("الموضع الأفقي", "Horizontal position")}
        <input type="range" min={24 + box.width / 2} max={516 - box.width / 2}
          step={1} value={box.x} onChange={event => edit({ x: event.target.valueAsNumber })} />
      </label>
      <label>{t("الموضع العمودي", "Vertical position")}
        <input type="range" min={24 + box.height / 2} max={936 - box.height / 2}
          step={1} value={box.y} onChange={event => edit({ y: event.target.valueAsNumber })} />
      </label>
      <label>{t("عرض النص", "Text width")}
        <input type="range" min={minimumTextBoxes[field].width} max={492} step={1} value={box.width}
          onChange={event => edit({ width: event.target.valueAsNumber })} />
      </label>
      <label>{t("حجم الخط", "Font size")}
        <input type="range" min={10} max={Math.min(96, Math.floor(box.height / 1.4))}
          step={1} value={box.size} onChange={event => edit({ size: event.target.valueAsNumber })} />
      </label>
      <label>{t("المحاذاة", "Alignment")}
        <select value={box.align} onChange={event => edit({ align: event.target.value as TextPlacement["align"] })}>
          <option value="right">{t("يمين", "Right")}</option>
          <option value="center">{t("وسط", "Centre")}</option>
          <option value="left">{t("يسار", "Left")}</option>
        </select>
      </label>
    </div>
  );
}

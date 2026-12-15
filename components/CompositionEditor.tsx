import { fontKeys, fontLabel } from "../lib/fonts";
import { minimumTextBoxes, type Composition, type CompositionField, type TextPlacement } from "../lib/composition";
import { readableInk, type Language } from "../lib/invitation";

export function CompositionEditor({ composition, language, change, paper, ink, field = "names" }: {
  composition: Composition; language: Language; paper: string; ink: string;
  field?: CompositionField; change: (composition: Composition) => void;
}) {
  const t = (ar: string, en: string) => language === "ar" ? ar : en;
  const box = composition.text[field];
  function edit(patch: Partial<TextPlacement>) {
    const next = { ...box, ...patch };
    next.height = Math.max(next.height, Math.ceil(next.size * 1.6));
    next.x = Math.max(24 + next.width / 2, Math.min(next.x, 516 - next.width / 2));
    next.y = Math.max(24 + next.height / 2, Math.min(next.y, 936 - next.height / 2));
    change({ ...composition, text: { ...composition.text, [field]: next } });
  }
  return <div className="type-inspector">
    <div className="inspector-grid">
      <label>{t("الخط", "Typeface")}<select value={box.font ?? ""} onChange={event => edit({ font: (event.target.value || undefined) as TextPlacement["font"] })}>
        <option value="">{t("خط التصميم", "Design default")}</option>{fontKeys.map(key => <option key={key} value={key}>{fontLabel(key, language)}</option>)}
      </select></label>
      <label>{t("الحجم", "Size")}<input type="number" min={10} max={96} value={box.size} onChange={event => {
        const value = event.target.valueAsNumber;
        if (Number.isFinite(value)) edit({ size: Math.max(10, Math.min(96, value)), fit: false });
      }} /></label>
    </div>
    <div className="type-toolbar"><label className="inline-colour">{t("اللون", "Colour")}<input type="color" value={box.colour ?? ink} onChange={event => edit({ colour: event.target.value })} /></label>
      <div className="segmented" role="group" aria-label={t("محاذاة النص", "Text alignment")}>
        {([['left', t("يسار", "Left")], ['center', t("وسط", "Centre")], ['right', t("يمين", "Right")]] as const).map(([align, label]) => <button type="button" key={align} aria-pressed={box.align === align} onClick={() => edit({ align })}>{label}</button>)}
      </div>
    </div>
    {readableInk(paper, box.colour ?? ink) !== (box.colour ?? ink) && <p className="inspector-hint" role="status">{t("اختاروا لونًا أوضح لتحسين القراءة.", "Choose a higher-contrast colour for easier reading.")}</p>}
    <details className="inspector-disclosure"><summary>{t("الموضع والمساحة", "Position & spacing")}</summary><div className="inspector-grid">
      <label>{t("أفقي", "Horizontal")}<input type="range" min={24 + box.width / 2} max={516 - box.width / 2} value={box.x} step={1} onChange={event => edit({ x: event.target.valueAsNumber })} /></label>
      <label>{t("عمودي", "Vertical")}<input type="range" min={24 + box.height / 2} max={936 - box.height / 2} value={box.y} step={1} onChange={event => edit({ y: event.target.valueAsNumber })} /></label>
      <label>{t("عرض النص", "Text width")}<input type="range" min={minimumTextBoxes[field].width} max={492} step={1} value={box.width} onChange={event => edit({ width: event.target.valueAsNumber })} /></label>
      <label>{t("ارتفاع المساحة", "Text area height")}<input type="range" min={Math.max(minimumTextBoxes[field].height, Math.ceil(box.size * 1.6))} max={220} step={1} value={box.height} onChange={event => edit({ height: event.target.valueAsNumber })} /></label>
    </div><label className="check-label"><input type="checkbox" checked={box.fit !== false} onChange={event => edit({ fit: event.target.checked })} />{t("تصغير النص تلقائيًا ليلائم المساحة", "Auto-fit text to its area")}</label><div className="inspector-actions"><button type="button" onClick={() => edit({ x: 270, align: "center" })}>{t("توسيط", "Centre on card")}</button><button type="button" onClick={() => edit({ colour: undefined, font: undefined })}>{t("خط ولون التصميم", "Use design styling")}</button></div></details>
  </div>;
}

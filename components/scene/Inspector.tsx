"use client";
import { useEffect, useRef } from "react";
import { fontKeys, fontLabel } from "../../lib/fonts";
import type { Invitation } from "../../lib/invitation";
import {
  SW, SH, enters, filters, loops, masks, textEffects,
  type Layer, type Motion, type PhotoLayer, type TextLayer,
} from "../../lib/scene";
import { effectLabels, enterLabels, filterLabels, loopLabels, maskLabels } from "../../lib/scene-labels";
import { Choice, Colour, Num, Range, Section, Toggle, readPhoto, type T } from "./controls";
import { Icon } from "../Icon";
import { mergeLabels, type MergeField } from "../../lib/merge";

export function Inspector({ t, ar, layer, inv, label, onPatch, onFacts, onAction, focusText, onFocused }: {
  t: T; ar: boolean; layer: Layer; inv: Invitation; label: string;
  onPatch: (patch: Partial<Layer>, record?: boolean) => void;
  onFacts: (facts: Invitation["facts"]) => void;
  onAction: (action: "duplicate" | "delete" | "forward" | "backward" | "front" | "back") => void;
  focusText: boolean; onFocused: () => void;
}) {
  const textBox = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const replace = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusText && textBox.current) {
      textBox.current.focus();
      textBox.current.scrollIntoView({ block: "center", behavior: "smooth" });
      onFocused();
    }
  }, [focusText, onFocused]);
  const m = layer.motion;
  const setMotion = (patch: Partial<Motion>) => onPatch({ motion: { ...m, ...patch } });
  const f = inv.facts;
  return <div className="inspector" aria-label={t("خصائص العنصر", "Element settings")}>
    <div className="inspector-head">
      <h3>{label}</h3>
      <div className="icon-row">
        <button type="button" onClick={() => onAction("duplicate")} aria-label={t("تكرار", "Duplicate")} title={t("تكرار", "Duplicate")}><Icon name="copy" size={16} /></button>
        <button type="button" onClick={() => onAction("forward")} aria-label={t("لقدّام", "Bring forward")} title={t("لقدّام", "Bring forward")}><Icon name="up" size={16} /></button>
        <button type="button" onClick={() => onAction("backward")} aria-label={t("لورا", "Send backward")} title={t("لورا", "Send backward")}><Icon name="down" size={16} /></button>
        <button type="button" onClick={() => onPatch({ locked: !layer.locked })} aria-pressed={!!layer.locked} aria-label={t("قفل", "Lock")} title={t("قفل", "Lock")}><Icon name={layer.locked ? "lock" : "unlock"} size={16} /></button>
        <button type="button" className="danger" onClick={() => onAction("delete")} aria-label={t("حذف", "Delete")} title={t("حذف", "Delete")}><Icon name="trash" size={16} /></button>
      </div>
    </div>

    {layer.kind === "text" && <Section title={t("النص", "Text")}>
      {layer.field === "date" ? <label className="ctl"><span>{t("التاريخ", "Date")}</span><input ref={textBox} type="date" value={f.date} onChange={e => onFacts({ ...f, date: e.target.value })} /></label>
        : layer.field === "time" ? <label className="ctl"><span>{t("الوقت", "Time")}</span><input ref={textBox} type="time" value={f.time} onChange={e => onFacts({ ...f, time: e.target.value })} /></label>
        : <label className="ctl"><span>{layer.field ? t("يتغير معه نص الصفحة", "Also updates the guest page") : t("الكلام", "Words")}</span>
          <textarea ref={textBox} rows={layer.field === "wording" ? 4 : 2} dir="auto" value={layer.field ? f[layer.field] : layer.text}
            onChange={e => layer.field ? onFacts({ ...f, [layer.field]: e.target.value }) : onPatch({ text: e.target.value } as Partial<TextLayer>, false)}
            onBlur={() => !layer.field && onPatch({}, true)} /></label>}
      {layer.field !== "date" && layer.field !== "time" && <div className="chip-row merge-chips" role="group" aria-label={t("اسم الضيف", "Guest name")}>
        {(Object.keys(mergeLabels) as MergeField[]).map(field => <button key={field} type="button" onClick={() => {
          const box = textBox.current as HTMLTextAreaElement | null;
          const value = layer.field ? f[layer.field] : layer.text;
          const start = box?.selectionStart ?? value.length, end = box?.selectionEnd ?? value.length;
          const next = value.slice(0, start) + "{" + field + "}" + value.slice(end);
          if (layer.field) onFacts({ ...f, [layer.field]: next }); else onPatch({ text: next } as Partial<TextLayer>, true);
          requestAnimationFrame(() => { box?.focus(); box?.setSelectionRange(start + field.length + 2, start + field.length + 2); });
        }}>+ {mergeLabels[field][ar ? 0 : 1]}</button>)}
      </div>}
      <Choice label={t("الخط", "Font")} value={layer.font} options={fontKeys.map(k => [k, fontLabel(k, ar ? "ar" : "en")] as const)} onChange={font => onPatch({ font } as Partial<TextLayer>)} />
      <Range label={t("الحجم", "Size")} value={layer.size} min={8} max={140} onChange={size => onPatch({ size } as Partial<TextLayer>, false)} />
      <Colour label={t("اللون", "Colour")} value={layer.colour} onChange={colour => onPatch({ colour } as Partial<TextLayer>)} />
      <div className="seg" role="group" aria-label={t("المحاذاة", "Alignment")}>
        {(["start", "center", "end"] as const).map(a => <button key={a} type="button" aria-pressed={layer.align === a} onClick={() => onPatch({ align: a } as Partial<TextLayer>)}>
          {a === "center" ? t("وسط", "Centre") : a === "start" ? t("بداية", "Start") : t("نهاية", "End")}</button>)}
      </div>
      <div className="seg" role="group" aria-label={t("تنسيق", "Style")}>
        <button type="button" aria-pressed={layer.bold} onClick={() => onPatch({ bold: !layer.bold } as Partial<TextLayer>)}><b>{t("عريض", "Bold")}</b></button>
        <button type="button" aria-pressed={!!layer.italic} onClick={() => onPatch({ italic: !layer.italic } as Partial<TextLayer>)}><i>{t("مائل", "Italic")}</i></button>
        <button type="button" aria-pressed={!!layer.upper} onClick={() => onPatch({ upper: !layer.upper } as Partial<TextLayer>)}>{t("كبتل", "CAPS")}</button>
      </div>
      <Choice label={t("التأثير", "Effect")} value={layer.effect} options={textEffects.map(e => [e, effectLabels[e][ar ? 0 : 1]] as const)} onChange={effect => onPatch({ effect } as Partial<TextLayer>)} />
      {layer.effect !== "none" && <Colour label={t("لون التأثير", "Effect colour")} value={layer.colour2 ?? (layer.effect === "chrome" ? "#1d2230" : "#ffffff")} onChange={colour2 => onPatch({ colour2 } as Partial<TextLayer>)} />}
      <Range label={t("تباعد الأسطر", "Line spacing")} value={layer.line} min={.8} max={2.4} step={.05} onChange={line => onPatch({ line } as Partial<TextLayer>, false)} />
      <Range label={t("تباعد الحروف (إنجليزي)", "Letter spacing")} value={layer.spacing} min={-3} max={24} step={.5} onChange={spacing => onPatch({ spacing } as Partial<TextLayer>, false)} />
      <Range label={t("انحناء (سطر إنجليزي واحد)", "Curve (one Latin line)")} value={layer.curve} min={-100} max={100} onChange={curve => onPatch({ curve } as Partial<TextLayer>, false)} />
    </Section>}

    {layer.kind === "sticker" && <Section title={t("الملصق", "Sticker")}>
      <Toggle label={t("لون واحد", "One colour")} value={!!layer.tint} onChange={v => onPatch(v ? { tint: "#2f2a26" } : { tint: undefined })} />
      {layer.tint && <Colour label={t("اللون", "Colour")} value={layer.tint} onChange={tint => onPatch({ tint })} />}
    </Section>}

    {layer.kind === "ornament" && <Section title={t("الشكل", "Shape")}>
      <Colour label={t("اللون", "Colour")} value={layer.colour} onChange={colour => onPatch({ colour })} />
      <Colour label={t("اللون الثاني", "Second colour")} value={layer.colour2} onChange={colour2 => onPatch({ colour2 })} />
      <Toggle label={t("معبّى", "Filled")} value={layer.fill} onChange={fill => onPatch({ fill })} />
      <Range label={t("سماكة الخط", "Line width")} value={layer.stroke} min={0} max={24} step={.5} onChange={stroke => onPatch({ stroke }, false)} />
    </Section>}

    {layer.kind === "photo" && <Section title={t("الصورة", "Photo")}>
      <button type="button" className="secondary-wide" onClick={() => replace.current?.click()}>{t("بدّلوا الصورة", "Replace image")}</button>
      <input ref={replace} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async e => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (file) try { onPatch({ src: await readPhoto(file) } as Partial<PhotoLayer>); } catch { /* ignored, the panel explains limits */ }
      }} />
      <Choice label={t("القص", "Shape")} value={layer.mask} options={masks.map(x => [x, maskLabels[x][ar ? 0 : 1]] as const)} onChange={mask => onPatch({ mask } as Partial<PhotoLayer>)} />
      <Choice label={t("فلتر", "Filter")} value={layer.filter} options={filters.map(x => [x, filterLabels[x][ar ? 0 : 1]] as const)} onChange={filter => onPatch({ filter } as Partial<PhotoLayer>)} />
      {layer.filter === "duotone" && <Colour label={t("لون الفلتر", "Tint")} value={layer.colour2 ?? "#ff4fa3"} onChange={colour2 => onPatch({ colour2 } as Partial<PhotoLayer>)} />}
      <Toggle label={t("إطار", "Frame")} value={!!layer.frame} onChange={v => onPatch({ frame: v ? "#ffffff" : undefined } as Partial<PhotoLayer>)} />
      {layer.frame && <Colour label={t("لون الإطار", "Frame colour")} value={layer.frame} onChange={frame => onPatch({ frame } as Partial<PhotoLayer>)} />}
      <Choice label={t("الملاءمة", "Fit")} value={layer.fit} options={[["cover", t("تعبّي الشكل", "Fill the shape")], ["contain", t("كاملة", "Show it all")]] as const} onChange={fit => onPatch({ fit } as Partial<PhotoLayer>)} />
      <Range label={t("تقريب", "Zoom")} value={layer.zoom} min={1} max={4} step={.05} onChange={zoom => onPatch({ zoom } as Partial<PhotoLayer>, false)} />
      <Range label={t("تحريك أفقي", "Pan across")} value={layer.panX} min={-1} max={1} step={.05} onChange={panX => onPatch({ panX } as Partial<PhotoLayer>, false)} />
      <Range label={t("تحريك عمودي", "Pan up and down")} value={layer.panY} min={-1} max={1} step={.05} onChange={panY => onPatch({ panY } as Partial<PhotoLayer>, false)} />
    </Section>}

    <Section title={t("الحركة", "Animation")}>
      <Choice label={t("الدخول", "Entrance")} value={m.enter} options={enters.map(e => [e, enterLabels[e][ar ? 0 : 1]] as const)} onChange={enter => setMotion({ enter })} />
      <Choice label={t("بعد الدخول", "Then")} value={m.loop} options={loops.map(l => [l, loopLabels[l][ar ? 0 : 1]] as const)} onChange={loop => setMotion({ loop, period: loop === "spin" ? 12 : loop === "twinkle" ? 2.2 : m.period })} />
      {m.enter !== "none" && <>
        <Range label={t("يبدأ بعد", "Starts after")} value={m.delay} min={0} max={8} step={.1} unit="s" onChange={delay => setMotion({ delay })} />
        <Range label={t("مدة الدخول", "Entrance length")} value={m.duration} min={.2} max={4} step={.1} unit="s" onChange={duration => setMotion({ duration })} />
      </>}
      {m.loop !== "none" && <Range label={t("سرعة الحركة", "Loop length")} value={m.period} min={.6} max={16} step={.2} unit="s" onChange={period => setMotion({ period })} />}
      <Toggle label={t("توهج", "Glow")} value={m.glow} onChange={glow => setMotion({ glow })} />
    </Section>

    <Section title={t("المكان والحجم", "Position & size")} open={false}>
      <div className="num-grid">
        <Num label="X" value={layer.x} onChange={x => onPatch({ x })} />
        <Num label="Y" value={layer.y} onChange={y => onPatch({ y })} />
        <Num label={t("العرض", "W")} value={layer.w} onChange={w => onPatch({ w: Math.max(6, w) })} />
        <Num label={t("الطول", "H")} value={layer.h} onChange={h => onPatch({ h: Math.max(6, h) })} />
      </div>
      <Range label={t("الدوران", "Rotation")} value={layer.rotation} min={-180} max={180} unit="°" onChange={rotation => onPatch({ rotation }, false)} />
      <Range label={t("الشفافية", "Opacity")} value={layer.opacity} min={0} max={1} step={.05} onChange={opacity => onPatch({ opacity }, false)} />
      <div className="seg">
        <button type="button" onClick={() => onPatch({ x: SW / 2 })}>{t("توسيط أفقي", "Centre across")}</button>
        <button type="button" onClick={() => onPatch({ y: SH / 2 })}>{t("توسيط عمودي", "Centre down")}</button>
      </div>
      <div className="seg">
        <button type="button" aria-pressed={!!layer.flip} onClick={() => onPatch({ flip: !layer.flip })}><Icon name="flip" size={15} />{t("قلب", "Flip")}</button>
        <button type="button" aria-pressed={!!layer.shadow} onClick={() => onPatch({ shadow: !layer.shadow })}>{t("ظل", "Shadow")}</button>
      </div>
    </Section>
  </div>;
}
